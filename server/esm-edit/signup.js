// Self-service sign-up (/esm/new, main origin): someone with the sign-up key sets up a Qualtrics-only ESM study
// and gets its private owner link. Nothing here needs an account.
import './page.css';
import { copy, el, status_, tip } from '../panel/ui.js';
import { citation, reportFooter } from './report.js';
import { installTooltips } from './tooltip.js';

const root = document.getElementById('root');
installTooltips();
document.title = 'Set up a Qualtrics ESM study';

const show = (...content) => root.replaceChildren(header(), ...content, el('div', { class: 'page' }, citation(), reportFooter('/api/esm-report')));
const header = () => el('div', { class: 'bar' },
  el('div', { class: 'bar-inner' },
    el('span', { class: 'brand' }, el('span', { class: 'mark', 'aria-hidden': 'true' }), 'Second Order'),
    el('span', { class: 'title' }, 'Qualtrics ESM study')));
const field = (label, input, hint, help) => el('label', { class: 'field' }, el('span', {}, label, help ? tip(help) : null), input, hint ? el('small', {}, hint) : null);
const hero = (eyebrow, title, ...lead) => el('header', { class: 'hero rise' }, el('p', { class: 'eyebrow' }, eyebrow), el('h1', {}, title), ...lead);
const appLink = () => el('a', { href: 'https://apps.apple.com/au/app/metaforge-live/id6758686932', target: '_blank', rel: 'noopener' }, 'MetaForge Live');

function done({ owner_url }) {
  const input = el('input', { class: 'url', readonly: true, value: owner_url, onclick: (e) => e.target.select() });
  show(el('div', { class: 'page' },
    hero('All done', 'Your study is set up', el('p', { class: 'lead' }, 'One last thing before you go: save your private link.')),
    el('section', { class: 'esm-card rise' },
      el('h3', {}, 'Your private link'),
      el('p', {}, status_('good', 'Ready'), ' This is your private link to the study. ', el('strong', {}, 'Copy it and bookmark it now: it is shown only once.')),
      el('div', { class: 'copy-row' }, input,
        el('button', { class: 'btn', type: 'button', onclick: async (e) => { e.target.textContent = (await copy(owner_url, input)) ? 'Copied' : 'Selected'; } }, 'Copy')),
      el('p', { class: 'note' }, 'Anyone with the link can change your study, so keep it to yourself. If you lose it, ask the person who gave you the sign-up key for a new one.')),
    el('section', { class: 'esm-card rise' },
      el('h3', {}, 'Next'),
      el('ol', { class: 'steps' },
        el('li', {}, 'Open your link. Under "Set up the survey for the app", add the Survey Flow steps to your Qualtrics survey and publish it.'),
        el('li', {}, 'Check the schedule (prompts per day, days, the daily window) and save.'),
        el('li', {}, 'Make a test code, enter it in the MetaForge app on your phone (', el('a', { href: 'https://apps.apple.com/au/app/metaforge-live/id6758686932', target: '_blank', rel: 'noopener' }, 'MetaForge Live'), ' on iPhone), and complete a survey: the participant table should show it.'),
        el('li', {}, 'Then make real codes, or set up a Qualtrics intake survey that gives each respondent a code.')),
      el('p', {}, el('a', { class: 'btn primary', href: owner_url }, 'Open my study')))));
}

(async () => {
  let open = false;
  try {
    open = (await (await fetch('/api/esm-signup', { cache: 'no-store' })).json()).open;
  } catch { /* shown below */ }
  if (!open) {
    return show(el('div', { class: 'page' }, hero('Qualtrics ESM study', 'Sign-up is closed',
      el('p', { class: 'lead' }, 'Setting up new studies is turned off at the moment. Please contact the person who sent you here.'))));
  }

  const inputs = {
    key: el('input', { type: 'password', required: true, autocomplete: 'off' }),
    name: el('input', { type: 'text', required: true, maxlength: 100, autocomplete: 'name' }),
    email: el('input', { type: 'email', required: true, maxlength: 200, autocomplete: 'email' }),
    institution: el('input', { type: 'text', maxlength: 150, autocomplete: 'organization', placeholder: 'e.g. University of Sydney' }),
    app_title: el('input', { type: 'text', required: true, maxlength: 80, placeholder: 'e.g. Daily mood study' }),
    survey_url: el('input', { type: 'url', required: true, maxlength: 500, placeholder: 'https://sydney.au1.qualtrics.com/jfe/form/SV_…' }),
  };
  const said = el('div', { class: 'form-message', role: 'status' });
  const submit = el('button', { class: 'btn primary', type: 'submit' }, 'Set up my study');

  async function send(e) {
    e.preventDefault();
    const body = Object.fromEntries(Object.entries(inputs).map(([k, input]) => [k, input.value.trim()]));
    if (!body.institution) delete body.institution;
    const missing = ['key', 'name', 'email', 'app_title', 'survey_url'].find((k) => !body[k]);
    if (missing) return said.replaceChildren(status_('critical', 'Not set up'), ' Fill in every field marked as required.');
    if (!inputs.email.checkValidity()) return said.replaceChildren(status_('critical', 'Not set up'), ' Check your email address.');
    submit.disabled = true;
    said.replaceChildren('Setting up…');
    try {
      const response = await fetch('/api/esm-signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Try again in a moment.');
      done(data);
    } catch (err) {
      submit.disabled = false;
      said.replaceChildren(status_('critical', 'Not set up'), ' ', err.message);
    }
  }

  const step = (n, title, text) => el('li', {}, el('span', { class: 'step-n' }, n), el('strong', {}, title), el('span', {}, text));
  show(el('div', { class: 'page' },
    hero('Experience sampling, made simple', 'Set up a Qualtrics ESM study',
      el('p', { class: 'lead' }, 'Run an experience sampling study with the free MetaForge phone app (', appLink(), ' on iPhone; an Android version is coming soon, so for now participants need an iPhone) and a survey you build in Qualtrics. ' +
        'Participants enter a code in the app and get notifications on your schedule; each notification opens your survey. You need the sign-up key from the person who sent you here.')),
    el('ol', { class: 'how rise' },
      step('1', 'Enter a code', 'Participants enter a code in the app.'),
      step('2', 'Get notified', 'Notifications arrive on your schedule.'),
      step('3', 'Answer in Qualtrics', 'Each notification opens your survey.')),
    el('section', { class: 'esm-card rise' },
      el('form', { class: 'esm-form', novalidate: true, onsubmit: send },
        el('h3', {}, 'About you'),
        el('div', { class: 'form-grid' },
          field('Sign-up key (required)', inputs.key, null, 'The key from the person who sent you here. It lets you set up a study without an account.'),
          field('Your name (required)', inputs.name),
          field('Your email (required)', inputs.email, 'Only to identify you if you lose your link', 'Never shown to participants. It is used only to confirm who you are if you lose your private link.'),
          field('Institution', inputs.institution, null, 'Optional: your university or organisation.')),
        el('h3', {}, 'Your study'),
        el('div', { class: 'form-grid' },
          field('Study name in the app (required)', inputs.app_title, 'What participants see', 'Shown to participants in the MetaForge app and in their notifications. You can change it later.')),
        el('div', { class: 'esm-form' }, field('Qualtrics survey link (required)', inputs.survey_url, 'The survey\'s anonymous link. You can add the Survey Flow steps after setting up.',
          'In Qualtrics, open Distributions and copy the Anonymous link. Each notification opens this survey.')),
        el('div', { class: 'form-actions' }, submit, said)))));
})();
