(() => {
  const form = document.querySelector(".ask-form");
  const input = form.querySelector("textarea");
  const send = form.querySelector(".ask-send");
  const status = form.querySelector(".ask-status");
  const transcript = document.querySelector(".ask-transcript");
  const suggestions = document.querySelector(".ask-suggestions");
  const restart = document.querySelector(".ask-new");
  let endpoint;
  let widget;
  let token;
  let pending;
  let history = [];
  let idleStatus = "Connecting to the assistant…";

  function appendMessage(label, value, sources = [], language) {
    const message = document.createElement("div");
    message.className = "ask-message";
    const name = document.createElement("div");
    name.className = "meta";
    name.textContent = label;
    const body = document.createElement("p");
    if (typeof language === "string" && /^[a-z]{2,3}(?:-[A-Za-z]{4})?$/.test(language)) {
      body.lang = language;
      body.dir = "auto";
    }
    body.textContent = value;
    message.append(name, body);

    const links = document.createElement("ul");
    links.className = "ask-sources meta";
    for (const source of sources.slice(0, 4)) {
      if (typeof source?.title !== "string" || typeof source.path !== "string" ||
          !/^\/(?:about\/|experience\/(?:[a-z0-9-]+\/)?|blog\/(?:[a-z0-9-]+\/)?)?(?:#[a-z0-9-]+)?$/.test(source.path)) continue;
      const link = document.createElement("a");
      link.href = source.path;
      link.textContent = source.title;
      const item = document.createElement("li");
      item.append(link);
      links.append(item);
    }
    if (links.childElementCount) message.append(links);
    transcript.append(message);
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
    daily_limit: "The assistant has reached its daily limit. Please try again tomorrow.",
    verification: "Verification expired or failed. Please try sending again.",
    invalid_request: "The question or conversation is too long. Try a shorter question or start a new conversation.",
    unavailable: "The assistant is temporarily unavailable. Please try again later.",
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || pending) return;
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
    transcript.hidden = false;
    restart.hidden = false;
    suggestions.hidden = true;
    send.disabled = true;
    input.value = "";
    status.textContent = "Preparing an answer…";
    const oldCount = transcript.childElementCount;
    appendMessage("You", question);
    const sentMessage = transcript.lastElementChild;

    try {
      const result = await fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history: history.slice(-3), token }),
        signal: controller.signal,
      });
      const data = await result.json();
      if (!result.ok) throw new Error(messages[data.code] || messages.unavailable);
      if (typeof data.answer !== "string" || !Array.isArray(data.sources)) throw new Error(messages.unavailable);
      if (pending !== controller) return;
      appendMessage("Terry’s AI assistant", data.answer, data.sources, data.language);
      history = [...history.slice(-2), { question, answer: data.answer }];
      status.textContent = "";
    } catch (error) {
      if (pending !== controller) return;
      sentMessage.remove();
      if (!oldCount) transcript.hidden = true;
      if (!input.value) input.value = question;
      status.textContent = Object.values(messages).includes(error.message) ? error.message : messages.unavailable;
    } finally {
      clearTimeout(timer);
      if (pending === controller) {
        pending = undefined;
        send.disabled = false;
        if (widget !== undefined) {
          token = undefined;
          window.turnstile.reset(widget);
        }
        input.focus();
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
      input.focus();
    }
  });
  restart.addEventListener("click", () => {
    pending?.abort();
    pending = undefined;
    history = [];
    input.value = "";
    transcript.replaceChildren();
    transcript.hidden = true;
    restart.hidden = true;
    suggestions.hidden = false;
    send.disabled = false;
    status.textContent = idleStatus;
    if (widget !== undefined) {
      token = undefined;
      window.turnstile.reset(widget);
    }
    input.focus();
  });
  configure();
})();
