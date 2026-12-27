# Moson Hun 50 waitlist

One interactive page that collects emails. The visitor carries a headlamp across the dark lake, and joining sends their lamp round the name in the ice. How many people joined is only shown on `/list`.

Next.js on Vercel, with sign-ups in a Postgres database.

## Launch

1. **GitHub:** create a new private repository and put everything in this folder in it.
2. **Vercel:** choose Add New, Project, and import the repository. Leave the settings as they are and deploy. The page works now, but sign-up shows an error until step 3.
3. **Database:** in the Vercel project, open Storage and create a **Neon** Postgres database. Pick the **Singapore** region if it is listed, because the site runs there (`vercel.json`). If Vercel asks for a credential type, keep **Long-lived secrets**. Connect it to this project. That adds `DATABASE_URL` for you.
4. **Redeploy:** open Deployments and redeploy the latest one so it picks up the database. The tables are made by themselves on the first visit.
5. Sign up once with your own email to check it.

## See the emails

Open `/list` on your site and type the password. It shows everyone who joined, how many joined each day and how many came from each link. Search, filter or press a column name to sort. Copy and Download for Excel take only the people you see after filtering.

The password is `LIST_PASSWORD` under Environment Variables in Vercel. Use at least 12 characters, and redeploy after you add or change it. Changing it signs everyone out.

## Know where people came from

Put a different link in each place. The word after `from=` is saved with the email:

- 7K's bio: `/?from=7k-bio`
- Moson Hun's bio: `/?from=mosonhun-bio`

`/list` makes new ones. The page's own share button uses `friend`. `/?lang=en` opens the page in English, and `/?from=7k-bio&lang=en` does both.

## Remove someone

Open the database from Vercel's Storage tab, go to Neon's SQL editor and run: `DELETE FROM signups WHERE email = 'name@mail.com';`

## Change things

| What | Where |
| --- | --- |
| All words, the date and the distances | `lib/copy.ts` |
| Colours, sizes, layout | `app/globals.css` |
| The lake, runners, lamps and cracks | `lib/scene.ts` |
| The ice sounds | `lib/sound.ts`, `public/assets/ice/` |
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
