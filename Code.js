/**
 * Google Apps Script לקבלת נתוני טופס הזמנת פלייר מ-GitHub Pages.
 * הסקריפט מבצע 3 פעולות אוטומטיות בכל שליחה:
 * 1. שומר קבצים מצורפים (תמונות/PDF) בתיקייה ב-Google Drive.
 * 2. מוסיף שורה חדשה ומסודרת ל-Google Sheets הפעיל.
 * 3. שולח מייל התראה עם כל הפרטים והקישורים לקבצים.
 */

// ====== הגדרות שחשוב לעדכן ======
const NOTIFICATION_EMAIL = "yaellshapiro101@gmail.com"; // <-- החליפי לכתובת המייל שלך
const DRIVE_FOLDER_NAME = "הזמנות פליירים - קבצים"; // שם התיקייה שתיפתח ב-Drive
const FINISHED_FOLDER_NAME = "הזמנות פליירים - מוכנים"; // תיקייה לפליירים הסופיים שתעלי מהדשבורד
const DASHBOARD_PASSWORD = "YROS6363"; // <-- שני כאן לסיסמה החזקה שלך (נבדקת רק בצד השרת!)

// הגדרות וואטסאפ דרך CallMeBot (חינמי ופשוט)
// כדי להפעיל: שולחים הודעת וואטסאפ למספר +34 644 71 81 99 עם הטקסט:
// "I allow callmebot to send me messages"
// ומעתיקים לכאן את ה-APIKEY שתקבלי חזרה:
const WHATSAPP_PHONE = "972528769040"; // <-- המספר שלך בפורמט בינלאומי בלי +
const WHATSAPP_API_KEY = ""; // <-- הדביקי כאן את ה-API Key (אם ריק - לא יישלח וואטסאפ)
// =================================

/**
 * מחזיר את כל ההזמנות מהגיליון בפורמט JSON עבור הדשבורד (dashboard.html)
 */
function doGet(e) {
  try {
    // אימות סיסמה בצד השרת לפני חשיפת הנתונים
    const providedPassword =
      e && e.parameter && e.parameter.password
        ? String(e.parameter.password)
        : "";
    if (!DASHBOARD_PASSWORD || providedPassword !== DASHBOARD_PASSWORD) {
      return ContentService.createTextOutput(
        JSON.stringify({ status: "unauthorized", message: "סיסמה שגויה" }),
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    ensureHeaders_(sheet);

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return ContentService.createTextOutput(
        JSON.stringify({ status: "success", orders: [] }),
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const values = sheet.getRange(2, 1, lastRow - 1, 20).getValues();
    const orders = values
      .map((row, idx) => ({
        rowIndex: idx + 2,
        createdAt:
          row[0] instanceof Date
            ? Utilities.formatDate(
                row[0],
                Session.getScriptTimeZone(),
                "dd/MM/yyyy HH:mm",
              )
            : String(row[0] || ""),
        fullName: String(row[1] || ""),
        phone: String(row[2] || ""),
        formats: String(row[3] || ""),
        printSizes: String(row[4] || ""),
        eventTitle: String(row[5] || ""),
        subTitle: String(row[6] || ""),
        eventContent: String(row[7] || ""),
        bonusLine: String(row[8] || ""),
        dateTime: String(row[9] || ""),
        hebrewDate: String(row[10] || ""),
        location: String(row[11] || ""),
        price: String(row[12] || ""),
        contactInfo: String(row[13] || ""),
        logos: String(row[14] || ""),
        logoOtherText: String(row[15] || ""),
        notes: String(row[16] || ""),
        filesText: String(row[17] || ""),
        status: String(row[18] || "חדש"),
        finishedFlyerUrl: String(row[19] || ""),
      }))
      .reverse();

    return ContentService.createTextOutput(
      JSON.stringify({ status: "success", orders }),
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: "error", message: error.toString() }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * קבלת בקשות POST: הזמנה חדשה מהטופס, עדכון סטטוס מהדשבורד, או העלאת פלייר סופי
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    ensureHeaders_(sheet);

    // פעולה מהדשבורד: עדכון סטטוס של הזמנה
    if (data.action === "updateStatus") {
      if (String(data.password || "") !== DASHBOARD_PASSWORD) {
        return ContentService.createTextOutput(
          JSON.stringify({ status: "unauthorized", message: "סיסמה שגויה" }),
        ).setMimeType(ContentService.MimeType.JSON);
      }
      const rowIndex = Number(data.rowIndex);
      if (rowIndex >= 2) {
        sheet.getRange(rowIndex, 19).setValue(data.status || "חדש");
      }
      return ContentService.createTextOutput(
        JSON.stringify({ status: "success" }),
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // פעולה מהדשבורד: העלאת הפלייר המוכן ושמירת הקישור שלו בעמודה 20
    if (data.action === "uploadFinishedFlyer") {
      if (String(data.password || "") !== DASHBOARD_PASSWORD) {
        return ContentService.createTextOutput(
          JSON.stringify({ status: "unauthorized", message: "סיסמה שגויה" }),
        ).setMimeType(ContentService.MimeType.JSON);
      }
      const rowIndex = Number(data.rowIndex);
      if (rowIndex >= 2 && data.file && data.file.base64) {
        const folder = getOrCreateFolder_(FINISHED_FOLDER_NAME);
        const blob = Utilities.newBlob(
          Utilities.base64Decode(data.file.base64),
          data.file.mimeType,
          `פלייר_מוכן_${data.eventTitle || "הזמנה"}_${data.file.name}`,
        );
        const savedFile = folder.createFile(blob);
        savedFile.setSharing(
          DriveApp.Access.ANYONE_WITH_LINK,
          DriveApp.Permission.VIEW,
        );
        const fileUrl = savedFile.getUrl();
        sheet.getRange(rowIndex, 20).setValue(fileUrl);
        return ContentService.createTextOutput(
          JSON.stringify({ status: "success", url: fileUrl }),
        ).setMimeType(ContentService.MimeType.JSON);
      }
      return ContentService.createTextOutput(
        JSON.stringify({ status: "error", message: "חסר קובץ להעלאה" }),
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // ====== הזמנה חדשה מהטופס ======
    const nowFormatted = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      "dd/MM/yyyy HH:mm",
    );

    // שמירת קבצים מצורפים ב-Google Drive (אם הועלו)
    const fileLinks = [];
    if (data.files && data.files.length > 0) {
      const folder = getOrCreateFolder_(DRIVE_FOLDER_NAME);
      data.files.forEach((file) => {
        const blob = Utilities.newBlob(
          Utilities.base64Decode(file.base64),
          file.mimeType,
          `${data.fullName || "לקוח"}_${file.name}`,
        );
        const savedFile = folder.createFile(blob);
        savedFile.setSharing(
          DriveApp.Access.ANYONE_WITH_LINK,
          DriveApp.Permission.VIEW,
        );
        fileLinks.push(`${file.name}: ${savedFile.getUrl()}`);
      });
    }
    const filesText =
      fileLinks.length > 0 ? fileLinks.join("\n") : "ללא קבצים מצורפים";

    // הוספת השורה לגיליון (כולל סטטוס ברירת מחדל "חדש" ועמודה ריקה לפלייר המוכן)
    sheet.appendRow([
      nowFormatted,
      data.fullName || "",
      data.phone || "",
      data.formats || "",
      data.printSizes || "",
      data.eventTitle || "",
      data.subTitle || "",
      data.eventContent || "",
      data.bonusLine || "",
      data.dateTime || "",
      data.hebrewDate || "",
      data.location || "",
      data.price || "",
      data.contactInfo || "",
      data.logos || "",
      data.logoOtherText || "",
      data.notes || "",
      filesText,
      "חדש",
      "",
    ]);

    // הוספת תפריט בחירה (Dropdown) לעמודת הסטטוס בשורה החדשה
    const lastRow = sheet.getLastRow();
    const statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(["חדש", "בתהליך", "הסתיים"], true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(lastRow, 19).setDataValidation(statusRule);

    // שליחת מייל התראה
    if (NOTIFICATION_EMAIL && NOTIFICATION_EMAIL !== "YOUR_EMAIL@gmail.com") {
      const subject = `🎨 הזמנת עיצוב חדשה: ${data.eventTitle || "ללא כותרת"} (${data.fullName || ""})`;
      const body = [
        `התקבלה הזמנת עיצוב פלייר חדשה!`,
        `----------------------------------------`,
        `👤 שם מלא: ${data.fullName}`,
        `📱 טלפון/וואטסאפ: ${data.phone}`,
        `📐 פורמט: ${data.formats} ${data.printSizes ? "(" + data.printSizes + ")" : ""}`,
        ``,
        `📝 טקסט למודעה:`,
        `• כותרת ראשית: ${data.eventTitle}`,
        data.subTitle ? `• תת-כותרת: ${data.subTitle}` : null,
        `• תוכן האירוע:\n${data.eventContent}`,
        data.bonusLine ? `• שורת בונוס: ${data.bonusLine}` : null,
        ``,
        `📅 מועד ומיקום:`,
        `• מועד: ${data.dateTime}`,
        data.hebrewDate ? `• תאריך עברי: ${data.hebrewDate}` : null,
        `• מיקום: ${data.location}`,
        data.price ? `• מחיר: ${data.price}` : null,
        `• פרטי קשר למודעה: ${data.contactInfo}`,
        ``,
        `🏷️ לוגואים שנבחרו: ${data.logos} ${data.logoOtherText ? "(" + data.logoOtherText + ")" : ""}`,
        data.notes ? `\n💬 הערות מיוחדות:\n${data.notes}` : null,
        ``,
        `📎 קבצים מצורפים:\n${filesText}`,
        `----------------------------------------`,
        `צפייה בטבלה המלאה: ${SpreadsheetApp.getActiveSpreadsheet().getUrl()}`,
      ]
        .filter(Boolean)
        .join("\n");

      MailApp.sendEmail(NOTIFICATION_EMAIL, subject, body);
    }

    // שליחת התראת וואטסאפ דרך CallMeBot (אם הוגדר API Key)
    sendWhatsAppNotification_(
      `🎨 הזמנת עיצוב חדשה!\n` +
        `👤 מאת: ${data.fullName || ""}\n` +
        `📌 כותרת: ${data.eventTitle || "ללא כותרת"}\n` +
        `📅 מועד: ${data.dateTime || ""}\n` +
        `📱 טלפון: ${data.phone || ""}`,
    );

    return ContentService.createTextOutput(
      JSON.stringify({ status: "success" }),
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: "error", message: error.toString() }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * יצירת כותרות לעמודות אם הגיליון ריק
 */
function ensureHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "תאריך ושעה",
      "שם מלא",
      "טלפון / וואטסאפ",
      "פורמט",
      "גדלי הדפסה",
      "כותרת ראשית",
      "תת-כותרת",
      "תוכן האירוע",
      "שורת בונוס",
      "יום, תאריך ושעה",
      "תאריך עברי",
      "מיקום",
      "מחיר",
      "פרטי קשר למודעה",
      "לוגואים קבועים",
      "פירוט לוגו אחר",
      "הערות מיוחדות",
      "קישורים לקבצים בדרייב",
      "סטטוס",
      "פלייר סופי (קישור)",
    ]);
    sheet.getRange(1, 1, 1, 20).setFontWeight("bold").setBackground("#F5F1E8");
  }
}

/**
 * פונקציית עזר לשליחת הודעת וואטסאפ דרך CallMeBot
 */
function sendWhatsAppNotification_(messageText) {
  if (!WHATSAPP_PHONE || !WHATSAPP_API_KEY) return;
  try {
    const encodedMsg = encodeURIComponent(messageText);
    const url = `https://api.callmebot.com/whatsapp.php?phone=${WHATSAPP_PHONE}&text=${encodedMsg}&apikey=${WHATSAPP_API_KEY}`;
    UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  } catch (err) {
    Logger.log("WhatsApp error: " + err.toString());
  }
}

/**
 * פונקציית עזר למציאת או יצירת תיקייה ב-Google Drive
 */
function getOrCreateFolder_(folderName) {
  const folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}
