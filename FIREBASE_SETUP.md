# הגדרת Firebase לשיתוף נתונים

כדי ששניכם תראו את אותן משימות, צריך להגדיר Firebase.

## שלבים:

1. **צור פרויקט Firebase:**
   - לך ל-https://console.firebase.google.com/
   - לחץ על "Add project" (הוסף פרויקט)
   - תן שם לפרויקט (למשל: "baby-tasks")
   - לחץ "Continue"

2. **הפעל Realtime Database:**
   - בתפריט השמאלי, לחץ על "Realtime Database"
   - לחץ על "Create Database"
   - בחר "Start in test mode" (לצורך פיתוח)
   - בחר מיקום (למשל: us-central1)
   - לחץ "Done"

3. **הוסף Web App:**
   - לחץ על האייקון `</>` (Add app)
   - תן שם לאפליקציה (למשל: "Baby Tasks")
   - לחץ "Register app"
   - העתק את פרטי הקונפיגורציה

4. **הכנס את הפרטים לקוד:**
   - פתח את הקובץ `src/firebase.js`
   - החלף את הערכים ב-`firebaseConfig` עם הפרטים שהעתקת

5. **הגדר כללי אבטחה (אופציונלי):**
   - ב-Realtime Database, לחץ על "Rules"
   - החלף את הכללים ל:
   ```json
   {
     "rules": {
       ".read": true,
       ".write": true
     }
   }
   ```
   - לחץ "Publish"

**הערה:** הכללים לעיל מאפשרים גישה חופשית. לפרודקשן, כדאי להוסיף אימות.

לאחר ההגדרה, כל המשימות יסתנכרנו אוטומטית בין המכשירים!


