# Selamer Dokan Tournament

A responsive community football tournament website and administration dashboard for **Selamer Dokan Tournament (SDT)** in Mirwarishpur, Begumganj, Noakhali, Bangladesh.

Live website: [selamerdokantournament.xyz](https://selamerdokantournament.xyz/)

The project presents tournament history, teams, awards, fixtures, results, news, sponsors, gallery content, registration, and location information through a bold football-inspired interface.

> The repository currently contains the complete frontend and a local-mode admin dashboard. Supabase authentication and database integration are planned for the next phase.

## Main Features

### Public Website

- Responsive mobile, tablet, laptop, and desktop layouts
- Champions, honours board, seasonal awards, and teams
- Fixtures, results, news, and gallery pages
- Sponsor showcase and dedicated About page
- Season 4 team registration form
- Google Maps location integration
- Mobile navigation and responsive footer
- Accessible labels, keyboard interactions, and reduced-motion support
- Page-specific SEO metadata, canonical URLs, social sharing image, sitemap, robots rules, favicon, and web app manifest
- Dedicated developer profile and independence disclaimer

### Admin Dashboard

- Responsive dashboard with mobile sidebar and dark mode
- Season, team, player, fixture, result, and award management
- News management with a safe rich-text editor
- Gallery and sponsor management
- Registration review, acceptance, rejection, and CSV export
- Tournament, public contact, and Google Maps settings
- Form validation and duplicate prevention
- Local browser persistence for frontend demonstrations

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- Browser Local Storage for admin preview data
- Google Fonts and Google Maps links
- Supabase planned for authentication, database, and storage
- Cloudflare Pages ready

## Project Structure

- index.html: Public homepage
- about.html: Tournament details and history
- fixtures.html: Upcoming match schedule
- results.html: Results and season winners
- gallery.html: Tournament gallery
- news.html: News and announcements
- developer.html: Independent developer information
- admin.html: Administration dashboard preview
- assets/css: Public and admin styles
- assets/js: Public and admin scripts
- assets/images/og-image.png: Open Graph and social sharing preview
- favicon.svg: Browser and installable-app icon
- sitemap.xml and robots.txt: Search engine discovery rules
- site.webmanifest: Installable web app metadata
- _headers: Cloudflare Pages security and asset-cache headers

## Run Locally

No installation or build command is required.

1. Clone the repository.
2. Open the project folder.
3. Open index.html in a browser.

For a better development experience, serve the directory with any local static server.

## Admin Preview

Open admin.html to access the frontend admin dashboard.

The current admin dashboard:

- Does not use real authentication
- Stores preview changes in the browser
- Does not modify data for other visitors
- Must not be considered production-secure until Supabase Auth and Row Level Security are connected

## Planned Supabase Integration

Planned resources include profiles, seasons, teams, players, fixtures, results, standings, awards, news, gallery, sponsors, registrations, and site settings.

Production security will include Supabase Auth, Row Level Security, storage policies, role-based permissions, and protected privileged operations.

Never expose a Supabase service-role key in frontend code or in this repository.

## Deploy to Cloudflare Pages

This is a static website and does not require a build step.

Recommended settings:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Production branch | main |
| Build command | Leave blank |
| Build output directory | . |
| Root directory | Repository root |

Cloudflare Pages will automatically deploy updates after each push to the production branch.

## Community Purpose

The website was created to support SDT as a community-focused, non-profit educational football initiative and to preserve local football history.

## Developer Disclaimer

The developer is an independent technical contributor and is not an owner, organiser, manager, team member, or official representative of Selamer Dokan Tournament. The developer has no involvement in tournament operations, registrations, team selection, match decisions, finances, sponsorship decisions, or administration.

For official tournament information, contact the SDT organisers through their official channels.

## Developer

**Kamrul Hossain**

- Portfolio: [kamrul.eu.org](https://kamrul.eu.org/)
- GitHub: [@kamrullab](https://github.com/kamrullab)

If you need a website, web application, technical support, or system administration assistance, feel free to get in touch.

## Contributing

Contributions that improve accessibility, responsiveness, performance, documentation, or maintainability are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a change.

## License

This project is available under the [MIT License](LICENSE).

