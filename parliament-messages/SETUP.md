# Parliament Session – Teacher Messages: Setup (about 5 minutes)

1. Create a new Google Sheet, for example "Parliament Messages".
2. Open **Extensions → Apps Script**.
3. Delete what is in `Code.gs` and paste in the contents of **Code.gs**.
4. Click **+ → HTML** and name the file `Index` (exactly that). Paste in the contents of **Index.html**.
5. Click **Save**, then **Deploy → New deployment → Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone with Google account** (or **Anyone** if teachers don't sign in to Google)
6. Click **Deploy**, allow the permissions, and copy the **Web app URL**.
7. Open the URL once. The **Teachers** and **Messages** tabs are created in the sheet.
8. The **Teachers** tab already lists the 12 high school teachers: Malathi, Sivaprasad, Madhuri, Vasudevarao, Bhavani, Hafeeza, Shamim, Rajashekar, Bhargavi, Rama, Mahendra and Lakshmi. Check the spellings, and add subjects in column B if you wish.
9. Share the Web app URL with the teachers on WhatsApp.

## Every day
- New messages appear in the **Messages** tab with the date, teacher, type and message.
- Tick **Read Out?** after a message is shared in the session.
- To see only tomorrow's messages, use **Data → Create a filter** on the *Session Date* column.

## Adding or removing teachers
Edit the **Teachers** tab. The dropdown updates the next time the page is opened. You never need to redeploy for this.
