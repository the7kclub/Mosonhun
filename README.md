# Moson Hun waitlist

One interactive page that collects emails. The visitor carries a headlamp across the dark lake, and every sign-up adds one more lamp around the name in the ice.

Next.js on Vercel, with sign-ups in a Postgres database.

## Launch

1. **GitHub:** create a new private repository and put everything in this folder in it.
2. **Vercel:** choose Add New, Project, and import the repository. Leave the settings as they are and deploy. The page works now, but sign-up shows an error until step 3.
3. **Database:** in the Vercel project, open Storage and create a **Neon** Postgres database. Pick the **Singapore** region if it is listed, because the site runs there (`vercel.json`). If Vercel asks for a credential type, keep **Long-lived secrets**. Connect it to this project. That adds `DATABASE_URL` for you.
4. **Redeploy:** open Deployments and redeploy the latest one so it picks up the database. The tables are made by themselves on the first visit.
5. Sign up once with your own email to check it.

## See the emails

Open the database from Vercel's Storage tab, go to Neon's SQL editor and run:

```sql
SELECT email, distance, lang, source, created_at FROM signups ORDER BY created_at DESC;
```

To remove someone who asks: `DELETE FROM signups WHERE email = 'name@mail.com';`

`distance` is 50, 21 or 5, or empty if the person did not pick one. If someone signs up again with another distance, the new one is kept.

`source` comes from the link. `/?utm_source=instagram` is saved as `instagram`. `/?lang=en` opens the page in English.

## Change things

| What | Where |
| --- | --- |
| All words, the date and the distances | `lib/copy.ts` |
| Colours, sizes, layout | `app/globals.css` |
| The lake, runners, lamps and cracks | `lib/scene.ts` |
| The ice sound | `lib/sound.ts` |
| Browser title and link preview text | `app/layout.tsx` |
| Link preview picture | `app/opengraph-image.jpg` |
| Saving emails | `app/api/lamp/route.ts`, `lib/db.ts` |

## Run on your computer

Needs Node 22 or newer. Copy `.env.example` to `.env.local` and fill in `DATABASE_URL`, then:

```
npm install
npm run dev
```

## Good to know

- No email is sent to people who sign up. This only keeps the list.
- One connection can sign up at most 60 times an hour, to slow down bots.
- Never put `DATABASE_URL` in GitHub. `.gitignore` already leaves `.env` files out.
- Fonts: Rubik and Manrope, SIL Open Font License.
