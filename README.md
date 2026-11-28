# Qadimiy obidalar — 3D ko'rgazma

Brauzerda aylantirib ko'riladigan 3D obidalar (Three.js). `npm install` shart emas: Three.js `public/vendor/` ichida tayyor turibdi.

## Ishga tushirish (VS Code terminalida)

```powershell
cd qadimiy-obidalar
node server.js
```

Brauzerda oching: http://localhost:4000

Port band bo'lsa: `$env:PORT=4100; node server.js`

> Fayllarni `index.html`'ni ikki marta bosib ochmang — brauzer ES modullarni `file://` orqali yuklamaydi. Server orqali oching.

## Boshqaruv

| Amal | Qanday |
|---|---|
| Aylantirish | sichqoncha chap tugmasi |
| Yaqinlashtirish | g'ildirak |
| Siljitish | o'ng tugma |
| Obida tanlash | ro'yxatdan yoki `1`–`5` tugmalari |
| Avto aylanish | `Bo'sh joy` |
| Kun / Tun | `N` |
| Ma'lumot paneli | `I` |
| **Kuzatuvchi (ichkariga kirib yurish)** | `V` yoki 🚶 tugmasi |
| To'liq ekran | `F` |

## Kuzatuvchi rejimi (birinchi shaxs)

`V` ni bosing — siz obida ichida yurasiz. **W A S D** yoki strelkalar — yurish, **Shift** — yugurish, **Bo'sh joy** — sakrash, sichqoncha — qarash (ekranni bir marta bosing; `Esc` sichqonchani ozod qiladi, sudrab ham qarash mumkin), **V** — chiqish.

| Obida | Qayerga kirish mumkin |
|---|---|
| Giza | Xeops ehromining shimoliy eshigi → kirish yo'lagi → Katta galereya → Shoh xonasi (sarkofag) |
| Kolizey | Shimoliy/janubiy darvozalar → arena, o'rindiqlar zinapoyasi, gipogey devorlari |
| Parfenon | Zinapoya → ustunlar orasi → sella ichi (ichki ustunlar, Afina haykali, mash'allar) |
| Registon | Uchala madrasaning peshtoqi → hovli (hovuz, daraxtlar, ichki ayvon) |
| Stounxenj | Tosh doira va trilitlar orasida, gulxan atrofida |

Eslatma: sensorli ekranlarda (telefon) yurish rejimi hozircha yo'q.

## Haqiqiy rasmlar va litsenziyalar

- `public/photos/tex/` — **Poly Haven** (polyhaven.com) fototeksturalari, **CC0** (cheklovsiz).
- `public/photos/*.jpg` — **Wikimedia Commons** fotosuratlari; muallif va litsenziya `public/photos/credits.json` da va ma'lumot panelida ko'rsatiladi (CC BY / CC BY-SA / Public domain).
- Modellar soddalashtirilgan; fotosuratlar asl ko'rinishni ko'rsatish uchun.

## Obidalar va animatsiyalar

| Obida | Jonli effektlar |
|---|---|
| Giza ehromlari | tuya karvoni, uchayotgan burgutlar |
| Kolizey | arena atrofida mash'allar (kechasi yorug'lik beradi), qushlar |
| Parfenon | qaldirg'ochlar |
| Registon | minoralardagi tebranayotgan bayroqlar, kaptarlar |
| Stounxenj | uchqunli gulxan, qarg'alar |

Hammasida: siljiyotgan bulutlar, yulduzlar, sekin aylanuvchi quyosh/oy (soyalar harakatlanadi).

## Fayllar tuzilishi

```
qadimiy-obidalar/
├─ server.js              — oddiy statik server
└─ public/
   ├─ index.html, style.css
   ├─ main.js             — sahna, osmon, kun/tun, kamera, interfeys
   ├─ monuments/
   │  ├─ index.js         — obidalar ro'yxati
   │  ├─ util.js          — materiallar, teksturalar, yordamchilar
   │  ├─ fx.js            — olov, qushlar, tuya, bayroq
   │  └─ giza.js, colosseum.js, parthenon.js, registan.js, stonehenge.js
   └─ vendor/             — Three.js (MIT litsenziya)
```

## Yangi obida qo'shish

1. `public/monuments/` ichida yangi fayl yarating (masalan, `petra.js`). Namuna: `stonehenge.js`.
2. U `{ id, name, place, era, text, facts, camera, shadow, maxDistance, build() }` obyektini eksport qilsin.
3. `build()` `THREE.Group` qaytarsin. Jonli effekt uchun `track(group, obyekt)` ishlating (`fx.js`).
4. `monuments/index.js` ga qo'shing.

Eslatma: raqamlar (o'lcham, yillar) taxminiy; modellar soddalashtirilgan.
