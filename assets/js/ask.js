(() => {
  const form = document.querySelector(".ask-form");
  const input = form.querySelector("textarea");
  const send = form.querySelector(".ask-send");
  const status = form.querySelector(".ask-status");
  const conversation = document.querySelector(".ask-conversation");
  const transcript = document.querySelector(".ask-transcript");
  const suggestions = document.querySelector(".ask-suggestions");
  const restart = document.querySelector(".ask-new");
  const copyStatus = document.querySelector(".ask-copy-status");
  let endpoint;
  let widget;
  let token;
  let pending;
  let history = [];
  let lastLanguage;
  let idleStatus = "Connecting to the assistant…";
  const languageTag = /^[a-z]{2,3}(?:-[A-Za-z]{4})?$/;

  function appendInline(element, text) {
    for (const [index, part] of text.split(/\*\*([^*\n]+)\*\*/).entries()) {
      if (index % 2 === 0) {
        element.append(part);
      } else {
        const strong = document.createElement("strong");
        strong.textContent = part;
        element.append(strong);
      }
    }
  }

  function renderAnswer(body, value) {
    const listPattern = /^\s*(?:([-+*])|(\d+)[.)])\s+(.+)$/;
    let block;
    for (const line of value.split(/\r?\n/)) {
      if (!line.trim()) {
        block = undefined;
        continue;
      }
      const item = listPattern.exec(line);
      const tag = !item ? "P" : item[2] ? "OL" : "UL";
      if (block?.tagName !== tag) {
        block = document.createElement(tag);
        if (tag === "OL") block.start = Number(item[2]);
        body.append(block);
      }
      if (item) {
        const entry = document.createElement("li");
        appendInline(entry, item[3]);
        block.append(entry);
      } else {
        if (block.hasChildNodes()) block.append("\n");
        appendInline(block, line);
      }
    }
  }

  function copyResponse(body) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ask-copy";
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy response");
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(body.innerText);
        if (!button.isConnected) return;
        button.textContent = "Copied";
        copyStatus.textContent = "Response copied.";
      } catch {
        if (!button.isConnected) return;
        copyStatus.textContent = "Could not copy automatically. Select the response text to copy it.";
        status.textContent = copyStatus.textContent;
      }
    });
    return button;
  }

  function appendMessage(role, value, sources = [], language) {
    const message = document.createElement("div");
    message.className = "ask-message ask-message-" + role;
    const name = document.createElement("div");
    name.className = role === "assistant" ? "ask-author" : "visually-hidden";
    name.textContent = role === "assistant" ? "Portfolio Assistant" : "You";
    const body = document.createElement("div");
    body.className = "ask-message-body";
    body.dir = "auto";
    if (typeof language === "string" && languageTag.test(language)) {
      body.lang = language;
    }
    if (role === "assistant") {
      renderAnswer(body, value);
    } else {
      const text = document.createElement("p");
      text.textContent = value;
      body.append(text);
    }
    message.append(name, body);

    const links = document.createElement("ul");
    links.className = "ask-sources";
    for (const source of sources.slice(0, 4)) {
      if (typeof source?.title !== "string" || typeof source.path !== "string" ||
          !/^\/(?:about\/|experience\/(?:[a-z0-9-]+\/)?|(?:blog|projects)\/(?:[a-z0-9-]+\/)?)?(?:#[a-z0-9-]+)?$/.test(source.path)) continue;
      const link = document.createElement("a");
      link.href = source.path;
      link.textContent = source.title;
      const item = document.createElement("li");
      item.append(link);
      links.append(item);
    }
    if (links.childElementCount) message.append(links);
    if (role === "assistant") message.append(copyResponse(body));
    transcript.append(message);
    return message;
  }

  function isNearBottom() {
    return conversation.scrollHeight - conversation.clientHeight - conversation.scrollTop < 64;
  }

  function scrollToLatest() {
    conversation.scrollTop = conversation.scrollHeight;
  }

  async function configure() {
    status.textContent = idleStatus;
    try {
      const response = await fetch(form.dataset.config, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("configuration unavailable");
      const config = await response.json();
      if (!config.endpoint) {
        idleStatus = "The assistant is currently offline.";
        return;
      }
      const address = new URL(config.endpoint);
      const loopback = ["localhost", "127.0.0.1"].includes(address.hostname);
      const localPreview = loopback && ["localhost", "127.0.0.1"].includes(location.hostname);
      if (address.username || address.password || address.pathname !== "/ask" || address.search || address.hash ||
          (address.protocol !== "https:" && !(address.protocol === "http:" && localPreview)) ||
          (!config.turnstileSiteKey && !localPreview)) throw new Error("invalid configuration");
      if (config.turnstileSiteKey) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          const timer = setTimeout(() => reject(new Error("verification timed out")), 8000);
          script.onload = () => { clearTimeout(timer); resolve(); };
          script.onerror = () => { clearTimeout(timer); reject(new Error("verification unavailable")); };
          document.head.append(script);
        });
        widget = window.turnstile.render(form.querySelector(".ask-verification"), {
          sitekey: config.turnstileSiteKey,
          action: "ask",
          theme: "auto",
          appearance: "interaction-only",
          size: "flexible",
          callback: (proof) => { token = proof; },
          "expired-callback": () => { token = undefined; },
          "error-callback": () => { token = undefined; status.textContent = "Verification could not load. Refresh and try again."; },
        });
      }
      endpoint = address;
      idleStatus = "";
    } catch {
      idleStatus = "The assistant is temporarily unavailable.";
    } finally {
      if (!pending) status.textContent = idleStatus;
    }
  }

  const messages = {
    rate_limit: "Too many requests. Please try again in a minute.",
    ip_daily_limit: "You’ve reached your daily limit of 20 AI requests. Please try again tomorrow.",
    daily_limit: "The daily AI usage limit has been reached. Please try again tomorrow.",
    verification: "Verification expired or failed. Please try sending again.",
    invalid_request: "The question or conversation is too long. Try a shorter question or start a new conversation.",
    unavailable: "The assistant is temporarily unavailable. Please try again later.",
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || pending) return;
    status.removeAttribute("lang");
    status.removeAttribute("dir");
    if (!endpoint) {
      status.textContent = idleStatus;
      return;
    }
    if (widget !== undefined && !token) {
      status.textContent = "Complete the verification, then send your question.";
      return;
    }

    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(), 30_000);
    suggestions.hidden = true;
    send.disabled = true;
    input.value = "";
    status.textContent = "Preparing an answer…";
    const sentMessage = appendMessage("user", question);
    scrollToLatest();

    try {
      const result = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history, lastLanguage, token }),
        signal: controller.signal,
      });
      const data = await result.json();
      if (!result.ok) {
        const error = new Error(messages[data.code] || messages.unavailable);
        if (data.code === "daily_limit" && typeof data.message === "string" && data.message.length <= 240 &&
            typeof data.language === "string" && languageTag.test(data.language)) {
          error.dailyNotice = { message: data.message, language: data.language };
        }
        throw error;
      }
      if (typeof data.answer !== "string" || !Array.isArray(data.sources)) throw new Error(messages.unavailable);
      if (pending !== controller) return;
      const followConversation = isNearBottom();
      appendMessage("assistant", data.answer, data.sources, data.language);
      history = [...history.slice(-1), { question }];
      if (typeof data.language === "string" && languageTag.test(data.language)) lastLanguage = data.language;
      status.textContent = "";
      if (followConversation) scrollToLatest();
    } catch (error) {
      if (pending !== controller) return;
      sentMessage.remove();
      if (!transcript.childElementCount) suggestions.hidden = false;
      if (!input.value) input.value = question;
      if (error.dailyNotice) {
        status.lang = error.dailyNotice.language;
        status.dir = "auto";
        status.textContent = error.dailyNotice.message;
      } else {
        status.textContent = Object.values(messages).includes(error.message) ? error.message : messages.unavailable;
      }
    } finally {
      clearTimeout(timer);
      if (pending === controller) {
        pending = undefined;
        send.disabled = false;
        if (widget !== undefined) {
          token = undefined;
          window.turnstile.reset(widget);
        }
        if (document.activeElement === document.body) input.focus({ preventScroll: true });
      }
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  suggestions.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) {
      input.value = button.textContent;
      input.focus({ preventScroll: true });
    }
  });
  restart.addEventListener("click", () => {
    pending?.abort();
    pending = undefined;
    history = [];
    lastLanguage = undefined;
    input.value = "";
    transcript.replaceChildren();
    suggestions.hidden = false;
    send.disabled = false;
    status.removeAttribute("lang");
    status.removeAttribute("dir");
    status.textContent = idleStatus;
    copyStatus.textContent = "";
    if (widget !== undefined) {
      token = undefined;
      window.turnstile.reset(widget);
    }
    conversation.scrollTop = 0;
    input.focus({ preventScroll: true });
  });
  configure();
})();
