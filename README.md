# Taehoon Yoon’s personal website

GitHub Pages serves the generated HTML, CSS, JavaScript, and authorized local images. The five public destinations are Home, About, Experience, Blog, and Ask AI. The optional inference backend lives next to this checkout in `portfolio-assistant/`.

## Preview and edit

From this directory, run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://localhost:8765/. Update the sources in `content/` or the page layouts in `scripts/build_site.py`, then run `python3 scripts/build_site.py`. Use `--check` to check that the generated pages are current. The shared header/footer template is `content/layout.html`. Review scope before rebuilding the assistant knowledge file with `python3 portfolio-assistant/build_knowledge.py`. The current assistant snapshot preserves approved language facts without the removed section anchor. The five restored posts have not been added to its knowledge scope.

Experience index entries are text-only. The detail page shows all of its approved photos after the narrative. To add one, register its local filename, dimensions, and alt text in `content/images.json`, then add the key to the entry’s `photos` list. The detail gallery is absent when there are no photos.

Projects, Resume, Contact, the former Global Student Ambassador Experience page, and the retired source inputs are preserved in the sibling `portfolio-local-archive/`, outside this publishable directory. The public footer shows LinkedIn; it can show Email once a verified public address is configured in `content/site.json`. No resume or CV exists in the public tree.

## Production workflow

The production destination is [Taehoon Yoon’s GitHub Pages site](https://taerryoon.github.io/) from the existing [GitHub repository](https://github.com/taerryoon/taerryoon.github.io). Verify the remote and Pages deployment branch before each change. Build and test the site, review staged files for private information or secrets, commit the relevant files, then push to the existing deployment branch. Verify the live URLs after Pages completes and report the commit and remaining issues. Keep private review copies and the AI backend outside this checkout. Destructive Git operations, significant permanent deletions, private material publication, paid services, hosting changes, and AI backend deployment require separate approval.

## Blog migration inventory

The [Wix index](https://terryyoonkr.wixsite.com/portfolio/blog) surfaced four posts. Page 2 showed the same four, with no exposed category links. The [Wix feed](https://terryyoonkr.wixsite.com/portfolio/blog-feed.xml) listed **nine unique posts**, including five from December 2024. All nine article URLs returned HTTP 200. The sitemap was unavailable and the public GitHub Pages Blog returned 404 at review time. The comparison below uses the local GitHub Pages checkout. Before this change it contained four posts. It now contains all nine accessible originals, with no duplicates. Dates follow the displayed Wix article date, which can differ from the RSS timestamp in UTC.

The chart was previously used as the latest article’s cover. Wix’s feed identifies a separate crop of the News1 image as the original cover. The chart remains inline only. The cover and image counts below are separate. An image reused as a cover counts once in the inline totals. All restored assets are local.

| Original article | Wix publication date | Wix cover status | Original → local inline images | Text, captions, and placement |
| --- | --- | --- | --- | --- |
| AI in Baseball and Its Impact on Fan Engagement in Korea and the U.S. | May 28, 2026 | News1 crop held for reuse clearance. The incorrect chart cover was removed. | 3 → 1 | All 20 paragraphs and the italic quotation. News1 umpire caption after paragraph 1, original chart with caption after paragraph 4, Yonhap fan caption after paragraph 7. Both news photographs are held. |
| BJT Business Japanese Proficiency Test | Aug 3, 2025 | Original score report restored locally | 1 → 1 | All 8 paragraphs. Original image after the last paragraph. Wix supplied no caption. |
| How Baseball Embodies Democracy and Capitalism in Its Global Expansion | May 20, 2025 | Yankee Stadium image held for rights confirmation | 1 → 0 | All 14 paragraphs. The same held image appeared after the last paragraph. Wix supplied no caption. |
| Leadership and Excellence Academies for Deltasigs (LEAD) | Feb 26, 2025 | Original conference photo restored locally | 1 → 1 | All 5 paragraphs. Original photo after the last paragraph. Wix supplied no caption. |
| Initiation | Dec 20, 2024 | Original Delta Sigma Pi group photo restored locally | 1 → 1 | All 3 paragraphs and the original photo after the last paragraph. Wix supplied no caption. |
| The Highest Power Defending Korea | Dec 20, 2024 | Original uniform portrait restored locally | 1 → 1 | All 4 paragraphs, including the bold/italic editorial note. Original photo after the last paragraph. Wix supplied no caption. |
| HSK (Chinese Proficiency Test) | Dec 20, 2024 | Original score report restored locally. Ticket and certificate number fields were already blank. | 1 → 1 | All 3 paragraphs. Original report after the last paragraph. Wix supplied no caption. |
| Usher Institute | Dec 20, 2024 | Classroom photo held pending clearance of student likenesses | 1 → 0 | Both paragraphs. The held photo originally followed the last paragraph. Wix supplied no caption. |
| High School Graduation | Dec 20, 2024 | Diploma photo held pending a publication-safe original | 1 → 0 | All 3 paragraphs. The held photo originally followed the last paragraph. Wix supplied no caption. |

All nine titles, displayed dates, article paragraphs, and semantic emphasis were compared with the original article pages. The Wix article bodies exposed no hyperlinks, heading blocks, lists, or multi-image grids. The three original captions found in the AI baseball article were retained next to the corresponding image or at its original position. The blog remains readable locally, with **5 original covers and 6 of 11 inline images**. All five outstanding inline images were retrieved. The publication gaps are rights or privacy review items, not retrieval failures. The author and update date remain hidden.

To complete the photo migration, confirm reuse rights for the News1 photo and its separate cover crop, the Yonhap fan photo, and the Yankee Stadium photo. Supply or approve a publication-safe classroom photo and a diploma image with birth date and document identifiers obscured. Retrieved review copies are outside the checkout in `portfolio-local-archive/wix-media/`.

## Other migration notes

- Campus Involvement shows the supplied dates for Delta Sigma Pi, Asian American Association, and Purdue Korebaps, and the verified Global Student Ambassador dates. The Global Student Ambassador entry is text-only and shows its dates beneath the title.
- All 12 employment organizations retain their verified dates, locations, and narrative text. The patrol roles remain under Purdue University Police Department and have title, dates, and location only, as in the source. No Experience entry has a verified role-specific photograph. Wix had one generic, shared banner, which is outside the public tree.
- Ask AI has a dedicated interface with an explicit unconfigured state. A separate Worker, knowledge exporter, and tests are in `portfolio-assistant/`. The portfolio has no visitor conversation storage or links to retired pages. Live inference and public deployment require review and approval.
