import { AVAILABLE_PACKAGES } from './compile.js';

// Returned by the get_authoring_guide tool. Written for the AI assistant that writes experiments.
export const authoringGuide = () => `# Writing a Second Order experiment

An experiment is one JavaScript module using jsPsych ${AVAILABLE_PACKAGES.jspsych} (v8 syntax). Each study has one live
experiment: update_experiment compiles it with pinned package versions (compile errors come back with line numbers) and
makes it live immediately, for previews and for participant links.

## The contract

\`\`\`js
import htmlKeyboardResponse from "@jspsych/plugin-html-keyboard-response";

// Optional: extra options for initJsPsych (e.g. on_trial_start, override_safe_mode). Do not set
// display_element; on_data_update and on_finish are chained, not replaced.
export const options = {};

// Required. Return the timeline array. May be async.
// context = { mode: "preview" | "live" | "simulation", recruitment: "prolific" | "sona" | "lab" | "none", version (revision number) }
export default function buildTimeline(jsPsych, context) {
  return [
    {
      name: "Welcome", // name every block and trial
      type: htmlKeyboardResponse,
      stimulus: "<p>Press any key to begin.</p>",
    },
  ];
}
\`\`\`

## Rules

- Never call initJsPsych or jsPsych.run: Second Order creates the instance, runs the timeline, saves every
  trial as it finishes, and ends the study (including the Prolific/SONA completion redirect). Do not add
  your own saving, fetch calls, redirects or "end of study" logic.
- Imports: only "second-order", "jspsych" and the packages listed below. No CDN scripts, no other npm
  packages, no files. Plugins are imported as default exports and used as \`type\`.
- Put everything the analysis needs in each trial's \`data\` (condition, correct response, \`correct\`, item ids),
  so every row stands alone. Use \`jsPsych.timelineVariable(...)\` for timeline variables in parameters, and
  \`jsPsych.evaluateTimelineVariable(...)\` inside functions.
- Participant IDs (Prolific PID/study/session, SONA id), run id, revision (which code ran), run_status, timestamps and
  \`trial_name\` (each trial's name) are added to the data by Second Order. Don't read URL parameters yourself.
- Reloads: a participant who reloads continues from the start of the top-level timeline item they were in
  (that item's partial rows are replaced; later rows get \`attempt\`). So keep top-level items reasonably
  short (e.g. instructions, practice, block 1, block 2) rather than one huge block. A participant who has
  completed the study can't take it again (across all its links).
- Inline HTML stimuli are fine. Inline <script> and on* attributes do not run (strict Content Security Policy).
- Between-subjects conditions: always \`await assignCondition(["a", "b"])\` (from "second-order"), which the server
  balances across participants on the link and records as a \`condition\` column (name it with
  { name: "group" }); buildTimeline must then be async. Never pick conditions with Math.random or
  jsPsych.randomization: that doesn't balance groups.
- Other randomisation (trial order etc.): jsPsych's own (randomize_order, sample, jsPsych.randomization.*).
  Second Order seeds it per participant, so a participant who reloads gets the same order.
- Give attention checks a name containing "attention check" so check_launch and the data can find them.
- Consent and debrief texts come from the document library (list_documents / get_document) or are written inline
  with consent({ html, ethics }) / debrief({ html, ethics }), where ethics is the researcher's approval reference.
  Use the wording the researcher gives you, verbatim; never invent or reword consent or debrief text, and never
  write it into a plain trial of your own: the blocks record which text each participant saw.

## Experience sampling (ESM) studies

For a study made of repeated short sessions (e.g. several prompts a day), export \`esm\` next to the default
export and return the timeline for \`context.session\` (1-based, default 1; participants open session N with
\`?session=N\` on their link):

\`\`\`js
export const esm = {
  notification: { title: "Quick check-in", body: "Takes about 2 minutes" }, // default for every session
  expires_minutes: 30,                                                       // how long a session stays open
  sessions: [ // or just a number, e.g. 14
    { name: "Day 1 morning", time: "Day 1, 09:00" },
    { name: "Day 1 evening", time: "Day 1, 19:00", notification: { title: "Evening reflection" }, expires_minutes: 60 },
  ],
};
export default function buildTimeline(jsPsych, context) { /* use context.session */ }
\`\`\`

This only describes the schedule: Second Order does not send notifications. The dashboard (show_dashboard) gets an
ESM tab listing the notifications and sessions, with a button to preview any session (the dashboard also takes
\`?session=3\`). simulate runs session 1.

## Standard lab blocks (import from "second-order")

\`\`\`js
import { deviceCheck, consent, demographics, fullscreen, preload, debrief, stimulus, stimuliIn } from "second-order";

return [deviceCheck({ devices: ["computer"] }), consent({ minutes: 15 }), demographics(), fullscreen(), preload(jsPsych), ...task, debrief()];
\`\`\`

- deviceCheck({ devices }) goes first. devices is a list of "computer", "tablet", "phone" (default ["computer"]).
  Participants on other devices are told why and the run ends without the completion redirect (not paid).
  Saves device_type, device_allowed, browser, OS and window size. Don't write your own device checks.
- consent({ minutes, document }): the Participant Information Statement and consent from the document library
  for the link's recruitment. For a lab member's account document defaults to the lab's main protocol (see
  list_documents); ask the researcher which protocol covers the study. An account that is not a lab member (see
  whoami: lab_member false) has NO default: it must name its own document, or write the text in the study with
  consent({ minutes, html, ethics }): html is the full Participant Information Statement as HTML (placeholders
  {{minutes}}, {{payment}}, {{credit}}, {{logo}}; use the pis-* classes of get_document texts for the same layout),
  ethics is the approval reference (e.g. "HREC 2026/123"). Ask the researcher for both; never make up either.
  The data records ethics and a fingerprint of the text as consent_form. A fresh install only has "example-protocol", placeholder wording that is
  not ethics-approved: the researcher must add their approved texts with save_document before real participants. minutes is the study length; it fills in the length and the
  Prolific payment (£6/hour) or SONA credit (1/hour, rounded up to 0.25). A protocol may have no
  in-lab form: if needed, the researcher provides approved wording and you add it with save_document.
- demographics(): age, gender, English as first language, saved as age, gender, english_first_language.
  Don't reword it; add extra questions as a separate trial after it.
- fullscreen(): asks to switch to full screen before the task (skipped where impossible, e.g. iPhones).
- preload(jsPsych): loads every stimulus of the study before the task; stops the run if loading fails.
- debrief({ document }): the document's debrief for the link's recruitment, put last; skipped where the
  document has none for that recruitment. debrief({ html, ethics }) writes it in the study instead (shown to
  every recruitment), recorded as debrief_form.
- Changing consent or debrief wording: only when the researcher explicitly asks. get_document, show them the
  exact new wording or changes, wait for their explicit confirmation, then save_document with a new form_label
  and researcher_confirmed: true. Live experiments using that document pick it up automatically.
- Previews show the Prolific version of the blocks; add ?recruitment=sona to a preview link for the SONA one.

## ESM / EMA studies (experience sampling on participants' phones)

Participants use the MetaForge phone app ("MetaForge Live" on iPhone: https://apps.apple.com/au/app/metaforge-live/id6758686932). The Android version is forthcoming, so for now
participants need an iPhone: say so in recruitment and screening. They enter a
single-use code, the app sends notifications on the study's schedule, and each notification opens the study's live
experiment as one session. Set up:

1. A study for the momentary survey: create_study, then update_experiment with a short, phone-friendly timeline
   (a minute or two: sliders, buttons, short text; no deviceCheck, consent, fullscreen or debrief, which belong in
   an intake study). Each session is a run with param_participant, param_sessionNumber, param_notificationTime and
   param_timezone in get_data. Keep top-level items short, as for any study.
2. set_esm_schedule (app_title, schedule_type, prompts_per_day, days, daily window, gaps, expiry, …).
3. Codes, either from create_esm_codes (the researcher sends them out; test: true for trying it on their own phone)
   or from the esmCode block in a separate intake study (consent, baseline measures, then the code). The intake
   study can be recruited on Prolific or SONA as usual; esm_status shows which intake participant got which code.

\`\`\`js
import { consent, demographics, esmCode } from "second-order";
// in the intake study's buildTimeline:
return [consent({ minutes: 10 }), demographics(), ...baseline, esmCode({ study: "my-diary-ab12cd" })];
\`\`\`

- esmCode({ study, instructions, button_label }): the ESM study's id is required, and that study must have an ESM
  schedule and the same owner (or one the intake study's owner can edit). It shows the code with install and
  enter instructions (instructions replaces them; HTML with {code} where the code goes) and saves esm_code.
  Previews issue test codes; simulate and the dashboard show SO-TEST-CODE.
- Survey hosted in Qualtrics: skip step 1. Ask the researcher for the survey's anonymous link (they can create the
  survey first and add the Survey Flow steps afterwards), then call set_esm_schedule with it as survey_url.
  The app opens that link for every prompt with ?participant, sessionNumber, notificationTime and timezone, which
  the survey must save as embedded data. The Web Service URL contains a secret that only exists once the link is
  saved, so the steps come from the response, not from memory. Walk the researcher through them one at a time and
  ask them to confirm they are in place before issuing real codes. The response lists the Survey Flow steps: the
  embedded data fields, a Web Service step (GET, with a secret URL) before the last block that tells Second Order
  the session is finished, and a last-block snippet that closes the survey in the app. Responses stay in Qualtrics
  (get_data is empty for the study); esm_status counts sessions from the Web Service calls. "Prevent multiple
  submissions" must be off, and the survey must be re-published after every change (the usual cause of sessions not
  counting; esm_status shows recent completion calls to tell). start_with_survey: true gives a test code an
  immediate survey; otherwise the app only offers one inside a prompt's window. Test with create_esm_codes test: true; end the study with set_esm_schedule closed: true.
- Blocks shown only in some sessions of a Qualtrics-hosted study (a baseline in the first survey, an end-of-study block, once a
  day): set_esm_schedule's response includes session_info, a Web Service step at the start of the survey that returns the
  participant's session, sessions_today, study_day and last_day for Branch elements. The app's own sessionNumber is 1 in the first survey.
- Researchers without an account can run a Qualtrics-only ESM study themselves at /esm/new with the sign-up key an admin
  sets (set_esm_signup_key); admins see them with list_self_service_esm. show_esm_dashboard is the in-chat editor.
- Intake survey built in Qualtrics: esm_intake_setup(ESM study id) returns a Web Service step that issues each
  respondent their own code (one per Qualtrics response), the embedded data field to show it from, and suggested
  instructions. Works for either kind of ESM study. Relay the steps, and have the researcher publish and test it.
- Track with esm_status (enrolled, sessions, compliance) and study_status. Close the "ESM app sessions" link
  (close_participant_link) to end the study.

## Stimuli

Images, audio, video and CSV/JSON/text files are uploaded to the study (create_upload_link for files the
researcher has, add_stimulus for a small text file you generate, create_upload_url to curl files or a zip from
your own sandbox, import_stimulus_from_url for public files) and
referred to by name:

\`\`\`js
stimulus: stimulus("faces/f1.png"),                       // one file's URL
timeline_variables: stimulusNamesIn("faces").map((face) => ({ face })),
// ...then in the trial:
stimulus: () => stimulus(jsPsych.evaluateTimelineVariable("face")),
data: { face: jsPsych.timelineVariable("face") },          // record the name, not the URL
\`\`\`

- Record stimulus names in data, never URLs (URLs are content hashes). Rows whose \`stimulus\` is an uploaded
  file also get a \`stimulus_name\` column automatically. Also available: stimuliIn(folder) for
  URLs, stimulusName(url) to map a URL back to its name.
- Stimuli are live: added, replaced or removed files reach the live experiment automatically (no update needed).
  stimulus() throws for a name that doesn't exist (simulate catches this). remove_stimulus deletes files from the
  server unless a saved version keeps them; it takes a list of names or a whole folder.
- Include preload(jsPsych) before the task when using stimuli.
- External https image/audio/video URLs also work but uploads are preferred (they can't change or vanish).

## Citing Second Order

When a researcher plans a write-up, preregistration or methods section, or asks how to cite the platform, give
this citation (for any study run on Second Order, including ESM studies with the MetaForge app):

  Double, K. S. (2026). Second Order and MetaForge: An AI-Native Platform for Online Behavioural Experiments and Ecological Momentary Assessment [Preprint]. Zenodo. https://doi.org/10.5281/zenodo.24920751

## Workflow

1. create_study (once), then update_experiment with the full module. Each update replaces the live experiment.
2. simulate (a few participants) after every update, and fix any errors or unexpected data before going on.
   Check value_counts (counted per participant for columns with one value per participant, e.g. condition):
   conditions balanced, and the columns the analysis needs present.
3. show_dashboard so the researcher can try it (in the chat where supported; always also give the
   dashboard_url). The dashboard lists the timeline and runs all of it, from any item or only one item,
   showing the data at the end; it saves nothing. It has a switch per assignCondition to pick the condition
   (kept while moving between views; dashboard_url?condition=speed opens on one). preview_url is the full
   participant experience and saves test data; add ?condition=speed to it to preview one condition.
4. check_launch (with the recruitment, completion URL and the columns the analysis needs); fix every fail and
   go through warnings with the researcher.
5. When they are happy: for Prolific (lab members only; whoami shows lab_member), create_prolific_draft (makes the link and the Prolific study: lab advert,
   US and UK, balanced male/female, pay from consent minutes), then launch_prolific_study and add_prolific_places,
   which return a quote first: show it, and send the confirm_code only after the researcher says yes. Spending
   is capped per study and per researcher per month. For SONA and others, create_participant_link. Links run
   the live experiment, so later updates (e.g. bug fixes) reach participants straight away; tell the researcher
   when an update will affect a study that is collecting data.
   Saved versions: only when the researcher asks, save_version stores a named snapshot (code and files) they
   can go back to with restore_version. Offer one before a big change during data collection.
   Follow-ups: a new experiment that mostly reuses this design (a changed manipulation, extra condition, new
   sample or replication) is a separate study. copy_study makes it (code, stimuli, exclusion rules) and records
   where it came from; then edit the copy. Keep update_experiment on the original for fixes to that experiment.
6. While collecting: study_status (completion, dropouts, browser errors). get_data returns trial rows as CSV
   in pages of whole sessions (follow next_offset; filter rows and pick columns to fit more per page; test
   data excluded unless include_test); create_download_link gives the researcher the full file
   without it passing through the chat. Withdrawals: delete_participant_data, only when the researcher asks.
7. Sharing and moving: export_study gives a zip of the whole study (code, stimuli, a standalone build that runs
   with no server, versions, consent/debrief texts, data, README) to publish or back up; mode "publish"
   pseudonymises participants, "archive" keeps everything. import_study turns an export back into a new study.

## Available packages (exact versions)

${Object.entries(AVAILABLE_PACKAGES).map(([name, version]) => `- ${name}@${version}`).join('\n')}
`;
