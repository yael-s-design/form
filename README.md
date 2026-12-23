# טופס הזמנת עיצוב פלייר + דשבורד ניהול | YS Graphic designer

מערכת פשוטה, חינמית ומעוצבת לניהול הזמנות עיצוב פליירים:

* **`index.html`** – טופס ההזמנה ללקוחות (כולל דחיסת תמונות אוטומטית ובחירת לוגואים).
* **`dashboard.html`** – דשבורד אישי לניהול ההזמנות, עדכון סטטוס ושמירת הפליירים הסופיים (מוגן בסיסמה בצד השרת).
* **`Code.gs`** – קוד Google Apps Script שמחבר את הטופס והדשבורד ל-Google Sheets, Google Drive, מייל והתראות וואטסאפ.
* **`logos/`** – תיקייה המכילה את לוגו המעצבת (`designer-logo.png`) וכל הלוגואים הקבועים לבחירה בטופס.

## מבנה התיקייה המומלץ ב-VS Code

```text
my-form/
├── index.html
├── dashboard.html
├── Code.gs
├── README.md
└── logos/
    ├── designer-logo.png
    └── ... (שאר הלוגואים בפורמט PNG)
```

## שלב 1: הקמת צד השרת ב-Google (`Code.gs`)

1. פתח **Google Sheets** חדש ותן לו שם (למשל: `הזמנות פליירים`).
2. בתפריט העליון לחץ על **הרחבות (Extensions)** ← **Apps Script**.
3. מחק את הקוד הקיים שם והדבק את כל התוכן של הקובץ `Code.gs`.
4. עדכן בראש הקובץ את הפרטים שלך:
   * `NOTIFICATION_EMAIL` – כתובת המייל שאליה יישלחו התראות על הזמנות חדשות.
   * `DASHBOARD_PASSWORD` – הסיסמה האישית שלך לכניסה לדשבורד (נבדקת רק בצד השרת של גוגל).
   * *(אופציונלי – וואטסאפ)*: `WHATSAPP_PHONE` ו-`WHATSAPP_API_KEY` דרך [CallMeBot](https://www.callmebot.com/blog/free-api-whatsapp-messages/).
5. לחץ למעלה על **Deploy** ← **New deployment**:
   * בחר סוג: **Web app**
   * **Execute as:** `Me`
   * **Who has access:** `Anyone`
6. לחץ **Deploy**, אשר את ההרשאות של גוגל, והעתק את הכתובת שמתקבלת (**Web app URL** המסתיימת ב-`/exec`).

> **שים לב:** בכל פעם שתשנה משהו בקובץ `Code.gs` בעתיד, יש ללחוץ **Deploy** ← **Manage deployments** ← עריכה ← **New version** ← **Deploy** כדי שהשינוי ייכנס לתוקף.

## שלב 2: חיבור הקבצים ל-Google Apps Script

1. פתח את **`index.html`** ב-VS Code, מצא את השורה:
   ```js
   const SCRIPT_URL = '';
   ```
   והדבק בתוך הגרשיים את הכתובת שקיבלת בשלב 1.
2. פתח את **`dashboard.html`** ב-VS Code, ומלא את **אותה כתובת בדיוק** במשתנה `SCRIPT_URL`.

## שלב 3: הרצה מקומית ב-VS Code (אופציונלי)

מומלץ להתקין את התוסף **Live Server** ב-VS Code. לאחר ההתקנה, לחץ קליק ימני על `index.html` או `dashboard.html` ובחר **Open with Live Server** כדי לראות שינויים בזמן אמת.

## שלב 4: העלאה ועדכון ב-GitHub

בתוך הטרמינל של VS Code (בתיקיית `my-form`), הרץ:

```bash
git add .
git commit -m "Update form, dashboard and README"
git push
```

לאחר הפעלת **GitHub Pages** (`Settings` ← `Pages` ← בחירת ענף `main` ולחיצה על `Save`), הקישורים הקבועים שלך הם:

* **טופס ללקוחות:** `https://yael-s-design.github.io/form/`
* **דשבורד ניהול:** `https://yael-s-design.github.io/form/dashboard.html`