<p>
    <a><img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" /></a>
    <a><img src="https://img.shields.io/badge/SpringBoot-239120?style=for-the-badge&logo=javascript&logoColor=white" /></a>
    <a><img src="https://img.shields.io/badge/Angular-E34F26.svg?&style=for-the-badge&logo=xampp&logoColor=white" /></a>
    <a><img src="https://img.shields.io/badge/MySQL-00000F?style=for-the-badge&logo=mysql&logoColor=white" /></a>
    <a><img src="https://img.shields.io/badge/CSS-239120?&style=for-the-badge&logo=css3&logoColor=white" /></a>
</p>


---
# ProConnect
## Introduction

The goal of this project is to implement a web application, which represents a professional social networking application, similar to LinkedIn. <br>

In the application there are 2 roles: __Administrator__ / __Professional__. The role of administrator is assigned to a specific user / users during the installation of the application. Each role corresponds to a separate graphical user interface through which:
* A) administrators manage the users of the application and export their data, 
* B) professionals manage information about their education and work experience, make requests to connect with other professionals and accept or reject connection requests, review and manage the network of affiliated professionals, post articles that can contain images and videos, post and respond to ads, see in their timeline the articles posted by affiliate professionals having the opportunity to comment on them, note their interest in specific posts and be notified of other users' interest in their posts, have private discussions with their affiliates professionals, navigate the presentation pages of other professionals, manage their login settings. 


## Implementation

When the application starts for the first time, it creates an administrator, who can see every member and export their data. The members are professionals, who have the ability to interact with other users, exchanging messages, making friends, responding to friend posts, and more. At the same time, they can create job ads as well as make requests to other users' ads, edit their personal information and ultimately create their own professional network.
SpringBoot and MySQL were used for the back-end implementation, while the Angular framework was used for the front-end.

## Team members

This project made by <a href="https://github.com/DivyakanthReddy123">Divyakanth Reddy</a>

# Set up

You need Java 17 or newer, MySQL 8.4 or newer, and Node.js 22 (22.22.3 or newer) or 24 (24.15 or newer) with npm.

1. __Settings.__ In `back-end/linkedin-clone/src/main/resources`, copy `application.properties.example` to `application.properties` and fill in what is yours. Git leaves your copy alone.
2. __A key for HTTPS.__ Run this at the top of the project to make a key for your own computer. It asks for a password, which also goes into your settings as `server.ssl.key-store-password`.
   ```bash
   keytool -genkeypair -alias proconnect -keyalg RSA -validity 825 -storetype PKCS12 -dname "CN=localhost" -ext "SAN=dns:localhost,ip:127.0.0.1" -keystore back-end/linkedin-clone/src/main/resources/proconnect.p12
   ```
3. __Back end.__ Run this in `back-end/linkedin-clone`. Then open https://localhost:8443 once and tell your browser to continue, because it doesn't know the key you just made.
   ```bash
   ./mvnw spring-boot:run
   ```
4. __Front end.__ Run these in `front-end`, then open http://localhost:4200.
   ```bash
   npm install
   npm start
   ```

Sign in as the administrator from your settings, or create an account.

__Emails and text messages__ are off until you [switch them on](SMS_EMAIL_NOTIFICATION_SETUP.md). They tell people about connection requests and new jobs, and an email brings the link for a forgotten password.

__Tests:__ `./mvnw test` in `back-end/linkedin-clone` and `npm test` in `front-end`. They need no database and no settings. GitHub runs them on every push.

## Updating from an older version

* Java 17, MySQL 8.4 and Node.js 22.22.3 are the oldest versions that work now. Keep a copy of your database before you update MySQL, for example with `mysqldump -u root -p linkedin_db > linkedin_db.sql`. Then run `npm install` in `front-end` again.
* The HTTPS key that used to be in this repository is gone, because everyone could read it. Make your own (step 2) and copy the `server.ssl` lines from the example into your settings.
* Set `app.jwt.secret` in your settings. Everyone has to sign in once more.
* Set `app.admin.email` and `app.admin.password` in your settings before you start. Everyone could read the old administrator's password on this page, so the first start replaces it with yours, or with a random one that it writes to the log once. If you gave that administrator another email address, change the password yourself under Settings.

## Sample people

`schema.sql` and `data.sql`, next to the settings, fill a database with five people to try things with. __They replace everything in the database `linkedin_db`.__ Everyone can read the passwords below, so keep these people on your own computer.

| Username | Password |
| ---- | ---- |
| papadopoulou@mail.com | 12345|
| anastasiou@mail.com | 12345|
| venetis@mail.com | 12345|
| evangeliou@mail.com | 12345|
| germanos@mail.com | 12345|

## Photos of the application

### Login page

![alt text](readme-photos/login.png)  


--- 

### Feed page

![alt text](readme-photos/feed.png)  

--- 

### Profile page

![alt text](readme-photos/profile.png)  

--- 
### Job page

![alt text](readme-photos/jobs.png)  

---

### Chat page

![alt text](readme-photos/chat.png)

--- 

© Divyakanth
