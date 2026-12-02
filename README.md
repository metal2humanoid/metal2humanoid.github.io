# Metal2Humanoid

Metal2Humanoid is a hands-on robotics course developed by its instructors and members of the Homebrew Robotics Network. In the January 2027 MIT IAP offering, students design actuators, assemble a shared humanoid, and test robot policies in simulation.

[Course website](https://metal2humanoid.github.io/) · [January course plan (PDF)](assets/docs/Metal2Humanoid_IAP_2027_Course_Plan.pdf) · [Student notebooks and robot models](https://github.com/hbrnetwork/metal2humanoid)

## Local development

Edit course content in `data/` and page templates in `src/`. From the repository root, use Node.js 18 or newer to build and check the static pages. The preview server requires Python 3.

```sh
npm run build
npm run check
npm run serve
```

Open `http://localhost:8000` to preview the site. Commit the regenerated pages alongside their source changes. `node build.js --check-links` also requests every external link and lists any that fail.

## Common updates

- **Schedule and calendar.** Every January session lives in `data/schedule.json` and appears in both the calendar and the week-by-week list. Set `"mandatory": true` on a session to give it the Mandatory badge and list it above the calendar. Leave `"time": null` while a time is undecided; it shows as “Time TBD”. `"published": false` keeps a session on file without showing it, which is how the optional Saturday sessions are stored.
- **Applications.** `apply` in `data/site.json` drives the banner under the header, the Apply button in the header, and the button in the introduction. All three disappear on their own when `closesAt` passes. Set `enabled` to `false` to remove them sooner.
- **Work-in-progress labels.** `wip` in `data/materials.json` puts the WIP tag on the Notes & code heading and each of its subsections, with a note under the heading saying the course repository may not be up to date. Remove `wip` once it is current, or set `"wip": false` on a single group to drop the tag there.
- **Course notes link.** `courseNotes` in `data/materials.json` is the highlighted box at the top of Notes & code and the sentence under the week-by-week heading. It points to the page where the course notes will live.
- **Picture beside the introduction.** `hero.image` in `data/course.json` shows the Berkeley Humanoid Lite reference model until the course’s own humanoid model is ready. `tools/render-hero.py` renders a MuJoCo model with a transparent background, so one file works on the dark and the light theme.
- **Course plan and link preview.** `tools/make-plan-pdf.py` turns `docs/course-plan.md` into the course plan PDF, and `tools/make-og.js` builds the link-preview image. Regenerate both when the schedule or the headline changes.

The site is light by default; the button in the header switches to the dark theme and remembers the choice. Colors and type are set at the top of `assets/css/site.css`.

## Media credits

- Willie McClinton recorded the MuJoCo simulations. The course team rendered the Berkeley Humanoid Lite hardware by UC Berkeley’s Hybrid Robotics group (hardware CC BY-SA 4.0, software MIT). Other clips feature Asimov Inc’s Asimov v0 (CERN-OHL-S 2.0) and RoboParty’s Roboto Origin (GPL-3.0). [Individual media credits](data/progress.json)
- The portraits of Ben Zandonati and Tomás Lozano-Pérez come from MIT LIS, Seth Robles’s from MIT School of Engineering, and Willie McClinton’s from USF College of Engineering. Rob Britton’s portrait was contributed to the project.
- The Homebrew Robotics Network owns its logo. Lato and Lora are distributed under the SIL Open Font License ([Lato](assets/fonts/Lato-OFL.txt), [Lora](assets/fonts/Lora-OFL.txt)).
