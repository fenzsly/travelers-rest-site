// The About page: its text is editable in Admin → Site settings (Markdown, with {placeholders}).
const { marked } = require('marked');
const { getSettings } = require('./settings');
const { sanitize } = require('./parse');

const DEFAULT_ABOUT = `**{site_name}** is a free website for reading English translations of web novels and light novels online. {site_description}

We currently host **{novels} novels** and **{chapters} chapters**{genres_sentence}.

## Reading on {site_name}

- A comfortable reader with dark, sepia and light themes, adjustable fonts and arrow-key navigation.
- Free accounts to keep a library, track your progress and get notified about new chapters.
- Ratings, reviews, comments and reactions on every novel and chapter.
- RSS feeds for the whole site and for each novel.

## Follow new chapters

Bookmark [{domain}](/), add novels to your library, or subscribe to the [RSS feed](/rss.xml).{social_sentence}

## Translations

{footer_text} If you are an author or rights holder and would like a work removed, please [contact us](/contact?topic=copyright) and we will respond promptly.

## Contact

Questions, feedback, problems with the site or business enquiries: use the [contact page](/contact){email_sentence}.
`;

/** Placeholders that can be used in the About text, with what they show. */
const PLACEHOLDERS = {
  '{site_name}': 'site name',
  '{site_description}': 'site description (SEO page)',
  '{novels}': 'number of novels',
  '{chapters}': 'number of chapters',
  '{genres_sentence}': '“, across genres like …”',
  '{domain}': 'your web address',
  '{social_sentence}': 'your social links (SEO page)',
  '{footer_text}': 'footer text',
  '{email_sentence}': '“or email …” (if a contact email is set)',
};

const DEFAULT_TERMS = `_Last updated: {today}_

By using **{site_name}** ({domain}) you agree to these terms. If you don't agree, please don't use the site.

## Using the site

- Reading on {site_name} is free. Some features (library, comments, novel requests, unlimited reading) need a free account.
- Use the site for personal, non-commercial reading only.
- Don't copy, scrape, download in bulk or republish chapters from this site, by hand or with automated tools, bots or AI crawlers. Automated access is blocked and may be reported.
- Don't try to break, overload or get around the site's security, reading limits or ads.

## Your account

- Give a real email address if you add one, and keep your password safe. You're responsible for what happens under your account.
- One person, one account. Accounts created by bots or in bulk are deleted.
- We may suspend or delete accounts that break these terms.

## Comments, reviews and requests

- You're responsible for what you post. No spam, harassment, hate, illegal content, or spoilers without a warning.
- By posting, you let us show your post on the site. We may edit or remove posts that break these rules.

## Content

- Original works on {site_name} belong to their authors. Other works belong to their respective rights holders.
- If you own the rights to something here and want it removed, see our [Copyright & DMCA policy](/copyright).

## Ads and supporters

The site is kept free by ads. Supporters may see no ads. Ads are provided by third parties; see our [Privacy policy](/privacy).

## No guarantees

The site is provided “as is”. We do our best to keep it running and accurate but can't promise it will always be available or error-free, and we aren't liable for losses from using it.

## Changes

We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it.

## Contact

Questions about these terms: use the [contact page](/contact){email_sentence}.
`;

const DEFAULT_COPYRIGHT = `_Last updated: {today}_

**{site_name}** respects the rights of authors, translators and publishers. Original works on this site are published by their authors. If you believe something on {site_name} infringes your copyright, tell us and we'll act quickly.

## How to send a takedown request (DMCA notice)

Send a message through our [contact form, choosing “Copyright / takedown request”](/contact?topic=copyright){email_sentence}, including:

1. Your name and contact details (email address), and who you represent if you act for the rights holder.
2. The work you own (title, author, publisher, and a link to the official version if there is one).
3. The exact pages on {site_name} you want removed (links to the novel or chapters).
4. A statement that you believe in good faith that this use isn't authorised by the rights holder, its agent or the law.
5. A statement that the information in your notice is accurate and that you are the rights holder or authorised to act for them.
6. Your full name as an electronic signature.

## What happens next

- We review every request, usually within **2 business days**, and remove or disable access to the material when the request is valid.
- We may contact you if anything is unclear.
- Repeated infringement by an uploader leads to their account being removed.

## Counter-notice

If your work was removed by mistake, send us a counter-notice through the same [contact form](/contact?topic=copyright) explaining why, with your contact details and signature. We may restore the material if the claim was wrong.

## Original works

Novels marked **Original work** are written for and published on {site_name} by their authors, who keep all rights. Copying or republishing them elsewhere without the author's permission is not allowed.
`;

/** Turn editable page text (Markdown with {placeholders}) into safe HTML. */
function renderText(text, extra = {}) {
  const s = getSettings();
  const values = {
    '{site_name}': s.site_name,
    '{domain}': (extra.baseUrl || '').replace(/^https?:\/\//, ''),
    '{footer_text}': s.footer_text,
    '{email_sentence}': s.contact_email ? ` or email [${s.contact_email}](mailto:${s.contact_email})` : '',
    '{today}': new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    ...extra.values,
  };
  const filled = text.replace(/\{[a-z_]+\}/g, (k) => (k in values ? values[k] : k));
  return sanitize(marked.parse(filled)).replace(/<a href="(\/[^/"][^"]*|\/|mailto:[^"]*)"[^>]*>/g, (m) => m.replace(/ target="_blank"| rel="[^"]*"/g, ''));
}

/** The About page as safe HTML, with placeholders filled in. */
function aboutHtml({ totals, genres, baseUrl }) {
  const s = getSettings();
  const links = (s.social_links || '').split(/\s+/).filter((l) => /^https?:\/\//.test(l));
  const values = {
    '{site_name}': s.site_name,
    '{site_description}': s.site_description,
    '{novels}': totals.novels.toLocaleString('en-US'),
    '{chapters}': totals.chapters.toLocaleString('en-US'),
    '{genres_sentence}': genres.length ? `, across genres like ${genres.slice(0, 6).map((g) => g.name).join(', ')}` : '',
    '{domain}': baseUrl.replace(/^https?:\/\//, ''),
    '{social_sentence}': links.length ? ` You can also find us here: ${links.map((l) => `[${l.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}](${l})`).join(', ')}.` : '',
    '{footer_text}': s.footer_text,
    '{email_sentence}': s.contact_email ? ` or email [${s.contact_email}](mailto:${s.contact_email})` : '',
  };
  const text = (s.about_body || DEFAULT_ABOUT).replace(/\{[a-z_]+\}/g, (k) => (k in values ? values[k] : k));
  // Links to this site's own pages (and email links) open normally; only outside links open in a new tab.
  return sanitize(marked.parse(text)).replace(/<a href="(\/[^/"][^"]*|\/|mailto:[^"]*)"[^>]*>/g, (m) => m.replace(/ target="_blank"| rel="[^"]*"/g, ''));
}

module.exports = { DEFAULT_ABOUT, DEFAULT_TERMS, DEFAULT_COPYRIGHT, PLACEHOLDERS, aboutHtml, renderText };
