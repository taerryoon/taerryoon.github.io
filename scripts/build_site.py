"""Build the checked-in static HTML. Run from any directory with Python 3.9+."""
from datetime import date
from html import escape
import json
from pathlib import Path
from string import Template
import sys

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content"
DOMAIN = "https://taerryoon.github.io/"
NAME = "Taehoon Yoon"
LINKEDIN = "https://www.linkedin.com/in/taehoon-terry-yoon/"
PRIMARY_NAV = {"about": "About", "experience": "Experience", "projects": "Projects", "blog": "Blog", "ask": "Ask AI"}
CHECK = "--check" in sys.argv
STALE = []
WRITTEN = []


def read_json(filename):
    return json.loads((CONTENT / filename).read_text(encoding="utf-8"))


IMAGES = read_json("images.json")
EXPERIENCE = read_json("experience.json")
ABOUT = read_json("about.json")
POSTS = read_json("posts.json")
PROJECTS = read_json("projects.json")
SITE = read_json("site.json")
SHELL = Template((CONTENT / "layout.html").read_text(encoding="utf-8"))


def email_link():
    email = SITE["professional_email"]
    return f'<a href="mailto:{escape(email)}">Email</a>' if email else ""


def photo(key, prefix, *, eager=False):
    filename, width, height, alt = IMAGES[key]
    loading = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (
        f'<img src="{prefix}assets/images/wix/{filename}" '
        f'alt="{escape(alt)}" width="{width}" height="{height}" {loading} draggable="false">'
    )


def paragraphs(items):
    return "\n".join(f"<p>{escape(item)}</p>" for item in items)


def time_html(value):
    day = date.fromisoformat(value)
    return f'<time datetime="{value}">{day:%b} {day.day}, {day.year}</time>'


def heading(title, lead=""):
    introduction = f'<p class="page-lead">{escape(lead)}</p>' if lead else ""
    return f'<header class="page-heading"><h1>{escape(title)}</h1>{introduction}</header>'


def back_link(section):
    return f'<a class="back-link" href="../">← All {section}</a>'


def render(path, title, description, body, *, active=None, image="terry-yoon.jpg"):
    segments = path.split("/") if path else []
    prefix = "../" * len(segments)
    current = active if active is not None else path
    links = []
    for route, label in PRIMARY_NAV.items():
        state = ""
        if current == route:
            state = ' aria-current="page"' if current == path else ' aria-current="location"'
        links.append(f'<a href="{prefix}{route}/"{state}>{label}</a>')

    canonical = DOMAIN + (path + "/" if path else "")
    page_title = f"{title} | {NAME}" if path else NAME
    result = SHELL.substitute(
        title=escape(page_title),
        description=escape(description),
        canonical=canonical,
        og_image=DOMAIN + "assets/images/" + image,
        prefix=prefix,
        site_css_version=26 if not path else (17 if active == "blog" else 15),
        primary_nav="\n        ".join(links),
        home_url=prefix or "./",
        home_state=' aria-current="page"' if not path else "",
        body=body.strip(),
        name=NAME,
        year=date.today().year,
        linkedin=LINKEDIN,
        email=email_link(),
    )
    result = "\n".join(line.rstrip() for line in result.split("\n"))
    output = ROOT / path / "index.html"
    if CHECK:
        if not output.exists() or output.read_text(encoding="utf-8") != result:
            STALE.append(output.relative_to(ROOT))
    else:
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(result, encoding="utf-8")
    WRITTEN.append(output)


def render_home():
    world_map = (CONTENT / "home-map.html").read_text(encoding="utf-8").rstrip()
    render("", NAME, "Personal website of Taehoon Yoon, also known as Terry Yoon, with work in international business, strategy, partnerships, marketing, and data analytics.", f"""
    <div class="shell home">
      <section class="home-feature" aria-labelledby="home-title">
        <div class="home-intro">
          <h1 id="home-title">Welcome aboard!</h1>
          <div class="home-copy">
            <div class="home-prose">
              <p class="home-lead">Hi, I'm Taehoon, but you can call me Terry.</p>
              <p class="home-lead" id="home-map-reference">I'm curious about how things work, how people connect, and how different perspectives can lead to better decisions.</p>
              <p class="home-links"><a href="about/">A little more about me <span aria-hidden="true">↗</span></a></p>
            </div>
{world_map}
          </div>
        </div>
        <img class="home-portrait" src="assets/images/home-headshot.webp" alt="Taehoon Yoon in a dark pinstriped suit" width="872" height="1090" fetchpriority="high" draggable="false">
      </section>
    </div>
    """)


def render_about():
    welcome = paragraphs(ABOUT["welcome"][1:])
    overview = paragraphs(ABOUT["overview"])
    activities = []
    for activity in ABOUT["campus_activities"]:
        name = activity.get("display_name", activity["name"])
        dates = activity.get("dates")
        metadata = [part for part in (activity.get("organization") if activity.get("show_organization", True) else None, timeline_dates(dates) if dates else None) if part]
        meta = f'<p class="about-secondary">{escape(" · ".join(metadata))}</p>' if metadata else ""
        description = paragraphs(activity.get("paragraphs", [])) if activity.get("show_description", True) else ""
        activities.append(f"""
              <div class="campus-activity">
                <h3 class="about-item-title">{escape(name)}</h3>
                {meta}{description}
                {photo_gallery(activity.get("photos", []), "../", name + " photographs", contain=activity.get("contain_photo", False))}
              </div>""")
    credentials = "\n".join(
        f"""            <div>
              <dt class="about-item-title">{escape(credential["name"])}</dt>
              <dd class="about-secondary">{escape(credential["issuer"])}</dd>
            </div>"""
        for credential in ABOUT["credentials"]
    )
    render("about", "About", "Taehoon (Terry) Yoon’s background, education, campus involvement and credentials.", f"""
    <div class="shell interior about-interior">
      <div class="about-page">
        <section aria-labelledby="about-title">
          <h1 class="about-heading" id="about-title">About</h1>
          {welcome}
        </section>
        <section aria-labelledby="interests">
          <h2 class="about-heading" id="interests">Professional Interests</h2>
          <p>I'm interested in business development, strategy, international business, partnerships, marketing, and data analytics.</p>
          {overview}
        </section>
        <section id="education" aria-labelledby="education-title">
          <h2 class="about-heading" id="education-title">Education</h2>
          <h3 class="about-item-title">Purdue University</h3>
          <p>B.S. Marketing, concentration in Data Analytics</p>
          <p class="about-secondary">Expected May 2027</p>
        </section>
        <section id="campus-involvement" aria-labelledby="campus-title">
          <h2 class="about-heading" id="campus-title">Campus Involvement</h2>
          <div class="campus-activities">{"".join(activities)}</div>
        </section>
        <section aria-labelledby="credentials-title">
          <h2 class="about-heading" id="credentials-title">Certifications &amp; Credentials</h2>
          <dl class="about-credentials">
{credentials}
          </dl>
        </section>
      </div>
    </div>
    """)


def photo_gallery(images, prefix, label, *, contain=False):
    if not images:
        return ""

    frames = "\n".join(
        f'<div class="photo-frame">{photo(key, prefix)}</div>'
        for key in images
    )
    gallery_class = "experience-photos campus-photo-contain" if contain else "experience-photos"
    return f"""
          <div class="{gallery_class}" role="group" aria-label="{escape(label)}">
            {frames}
          </div>"""


def timeline_dates(dates):
    start, separator, end = dates.partition(" - ")
    if not separator:
        return start
    if end != "Present" and start[-4:] == end[-4:]:
        start = start.rsplit(" ", 1)[0]
    return f"{start} – {end}"


def experience_narrative(role, prefix):
    narrative = role.get("paragraphs", [])
    insertions = {}
    for item in role.get("inline_content", []):
        after = item["after"]
        if not 1 <= after <= len(narrative):
            raise ValueError(f"Invalid paragraph number for {role['title']}: {after}")
        if "photo" in item:
            key = item["photo"]
            filename = IMAGES[key][0]
            focal_y = item.get("focal_y", 50)
            if not isinstance(focal_y, int) or not 0 <= focal_y <= 100:
                raise ValueError(f"Invalid image focal point for {filename}: {focal_y}")
            position = f' style="--experience-photo-y: {focal_y}%"' if focal_y != 50 else ""
            markup = (f'<figure class="experience-inline-photo"{position}><div class="photo-frame">{photo(key, prefix)}</div>'
                      f'<figcaption>{escape(item["caption"])}</figcaption></figure>')
        else:
            markup = (f'<p class="experience-reference"><a href="{escape(item["url"], quote=True)}" '
                      f'target="_blank" rel="noopener noreferrer">{escape(item["label"])}</a></p>')
        insertions.setdefault(after, []).append(markup)

    blocks = []
    for index, paragraph in enumerate(narrative, start=1):
        blocks.append(f"<p>{escape(paragraph)}</p>")
        blocks.extend(insertions.get(index, ()))
    return "\n".join(blocks)


def render_experience():
    icon = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{}</svg>')
    calendar = icon.format('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>')
    pin = icon.format('<path d="M20 10c0 4.4-4.9 8.9-8 11-3.1-2.1-8-6.6-8-11a8 8 0 1 1 16 0Z"/>'
                      '<circle cx="12" cy="10" r="2.5"/>')
    entries = []
    for entry in EXPERIENCE:
        company = escape(entry["company"])
        images = entry.get("photos", [])
        roles = "\n".join(
            f'<li class="timeline-role"><span class="timeline-dates meta">{escape(timeline_dates(role["dates"]))}</span>'
            f'<span>{escape(role["title"])}</span></li>'
            for role in entry["roles"]
        )
        entries.append(f"""
        <li class="timeline-entry">
          <h2>{company}</h2>
          <ul class="timeline-roles">{roles}</ul>
          <a class="timeline-link" href="{entry["slug"]}/" aria-label="View experience at {company}">View experience</a>
        </li>""")
        details = []
        # The source follows the reverse-chronological timeline. Detail pages tell the story in order.
        for role in reversed(entry["roles"]):
            narrative = experience_narrative(role, "../../")
            description = f'<div class="job-description">{narrative}</div>' if narrative else ""
            details.append(f"""
            <section class="job-role">
              <h2>{escape(role["title"])}</h2>
              <div class="job-meta meta">
                <div>{calendar}<span>{escape(role["dates"])}</span></div>
                <div>{pin}<span>{escape(role["location"])}</span></div>
              </div>
              {description}
            </section>""")
        intro = entry.get("intro", [])
        introduction = f'<div class="job-description experience-intro">{paragraphs(intro)}</div>' if intro else ""
        render("experience/" + entry["slug"], entry["company"],
               entry.get("description", f"Roles and responsibilities at {entry['company']}."), f"""
        <article class="shell interior detail experience-detail">
          {back_link("experience")}
          {heading(entry["company"])}{introduction}{"".join(details)}{photo_gallery(images, "../../", "Experience photographs")}
        </article>
        """, active="experience")
    render("experience", "Experience", "Terry Yoon’s work experience in the United States and South Korea.", f"""
    <div class="shell interior timeline-page">
      {heading("Experience")}
      <ol class="career-timeline">{"".join(entries)}
      </ol>
    </div>
    """)


def presentation_viewer(source):
    def icon(path):
        return (f'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" '
                f'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
                f'<path d="{path}"/></svg>')

    return f"""
      <section class="presentation" data-pdf="{escape(source, quote=True)}" tabindex="0" aria-label="Project presentation">
        <div class="presentation-stage"><canvas role="img" aria-label="Presentation slide" hidden></canvas></div>
        <p class="presentation-status" role="status">Loading presentation…</p>
        <noscript><p>Enable JavaScript to view the presentation.</p></noscript>
        <div class="presentation-controls" hidden>
          <button type="button" data-previous aria-label="Previous slide" disabled>{icon("m15 18-6-6 6-6")}</button>
          <output aria-live="polite" aria-label="Slide position"></output>
          <button type="button" data-next aria-label="Next slide" disabled>{icon("m9 18 6-6-6-6")}</button>
          <button type="button" data-expand aria-label="Enter full screen">{icon("M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5")}</button>
        </div>
      </section>
      <dialog class="presentation-dialog" aria-label="Full-screen presentation"></dialog>
      <script type="module" src="../../assets/js/presentation.js"></script>"""


def project_report(project):
    report = project.get("report")
    if not report:
        return '<div class="story project-report">' + paragraphs([project["description"]]) + "</div>"

    findings = "".join(
        f"<li><strong>{escape(label)}</strong> {escape(text)}</li>"
        for label, text in report["findings"]
    )
    return f"""
          <div class="story project-report">
            <section><h2>Summary</h2>{paragraphs(report["summary"])}</section>
            <section><h2>Methodology</h2>{paragraphs(report["methodology"])}</section>
            <section><h2>Key Findings</h2><ul>{findings}</ul></section>
            <section><h2>Conclusion</h2>{paragraphs(report["conclusion"])}</section>
          </div>"""


def render_projects():
    intro = "Exploring business challenges through research, data, and strategy."
    entries = []
    for project in sorted(PROJECTS, key=lambda item: item["completed"], reverse=True):
        if not project["published"]:
            continue
        slug, title = project["slug"], escape(project["title"])
        completed = project["completed"]
        month = f'<time datetime="{completed}">{date.fromisoformat(completed + "-01"):%B %Y}</time>'
        context = escape(" · ".join(project[key] for key in ("type", "course", "organization") if project.get(key)))
        description = escape(project.get("index_description", project["description"]))
        source = project["presentation"]
        if not (ROOT / source).is_file():
            raise ValueError(f"Missing approved presentation for {slug}: {source}")
        repository = escape(project["repository"], quote=True)
        application = project.get("application")
        application_link = (
            f'<p><a href="{escape(application, quote=True)}" target="_blank" rel="noopener noreferrer">'
            'Interactive Application <span aria-hidden="true">↗</span></a></p>' if application else ""
        )
        entries.append(f"""
        <li class="blog-entry">
          <span class="meta project-meta">{month}</span>
          <h2>{title}</h2>
          <p class="meta project-meta">{context}</p>
          <p>{description}</p>
          <a class="blog-read" href="{escape(slug)}/" aria-label="View project: {title}">View project</a>
        </li>""")
        render("projects/" + slug, project["title"], project["description"], f"""
        <article class="shell interior detail article">
          <link rel="stylesheet" href="../../assets/css/presentation.css?v=5">
          <p class="meta project-meta">{month}</p>
          {heading(project["title"])}
          <p class="meta project-meta">{context}</p>
          {project_report(project)}
          {presentation_viewer("../../" + source)}
          <p><a href="{repository}" target="_blank" rel="noopener noreferrer">GitHub Repository
          <span aria-hidden="true">↗</span></a></p>
          <p class="meta">Explore the datasets, source code, and project documentation.</p>
          {application_link}
          <p class="project-back"><a class="back-link" href="../">← Back to Projects</a></p>
        </article>
        """, active="projects")
    render("projects", "Projects", intro, f"""
    <div class="shell interior blog-page">
      <link rel="stylesheet" href="../assets/css/presentation.css?v=4">
      {heading("Projects", intro)}
      <ul class="blog-archive">{"".join(entries)}
      </ul>
    </div>
    """)


def render_blog():
    entries = []
    for post in POSTS:
        preview = post.get("preview")
        entries.append(f"""
        <li><a class="blog-entry" href="{post["slug"]}/">
          <span class="meta">{time_html(post["date"])}</span>
          <h2>{escape(post["title"])}</h2>
          <span class="blog-read">Read article</span>
        </a></li>""")
        article = (CONTENT / "posts" / (post["slug"] + ".html")).read_text(encoding="utf-8")
        render("blog/" + post["slug"], post["title"], post["description"], f"""
        <article class="shell interior detail article blog-article">
          {back_link("posts")}
          {heading(post["title"])}
          <p class="meta detail-meta">{time_html(post["date"])}</p>
          <div class="story">{article}</div>
        </article>
        """, active="blog", image="wix/" + IMAGES[preview][0] if preview else "terry-yoon.jpg")
    intro = "Moments and reflections from my journey so far."
    render("blog", "Blog", intro, f"""
    <div class="shell interior blog-page">
      {heading("Blog", intro)}
      <ul class="blog-archive">{"".join(entries)}
      </ul>
    </div>
    """)


def render_ask():
    render("ask", "Ask AI", "Ask an AI assistant about Taehoon Yoon’s public background, experiences, skills, and interests.", """
    <div class="shell interior ask-page">
      <header class="ask-intro">
        <h1>Curious about me?</h1>
        <p>Ask my AI assistant about my background, experiences, skills, or interests.</p>
      </header>
      <section class="ask-chat" aria-labelledby="ask-title">
        <header class="ask-chat-header">
          <h2 id="ask-title">Portfolio Assistant</h2>
          <button type="button" class="ask-new">New chat</button>
        </header>
        <div class="ask-conversation" role="region" aria-label="Chat history" tabindex="0">
          <div class="ask-suggestions" role="group" aria-label="Suggested questions">
            <button type="button">What is Terry's professional background?</button>
            <button type="button">What did he work on at ICONIX?</button>
            <button type="button">What languages does Terry speak?</button>
            <button type="button">What are his professional interests?</button>
          </div>
          <div class="ask-transcript" role="log" aria-label="Conversation"></div>
        </div>
        <form class="ask-form" data-config="../assets/data/ask-config.json">
          <div class="ask-verification"></div>
          <p class="ask-status" role="status"></p>
          <label class="visually-hidden" for="ask-question">Your question</label>
          <div class="ask-composer">
            <textarea id="ask-question" rows="2" maxlength="500" placeholder="Ask anything about Terry..." required></textarea>
            <button class="ask-send" type="submit" aria-label="Send question">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>
            </button>
          </div>
          <p class="ask-usage">Daily usage limits apply. Availability may vary depending on demand.</p>
        </form>
        <p class="ask-copy-status visually-hidden" role="status"></p>
      </section>
      <p class="ask-disclosure meta">AI-generated responses based on information provided by Terry.</p>
      <noscript><p>The AI assistant requires JavaScript. You can still browse <a href="../about/">About</a> and <a href="../experience/">Experience</a>.</p></noscript>
    </div>
    <script src="../assets/js/ask.js?v=6" defer></script>
    """)


if __name__ == "__main__":
    render_home()
    render_about()
    render_experience()
    render_projects()
    render_blog()
    render_ask()
    if STALE:
        sys.exit("Rebuild these pages: " + ", ".join(map(str, STALE)))
    print(f"{'Checked' if CHECK else 'Built'} {len(WRITTEN)} static pages.")
