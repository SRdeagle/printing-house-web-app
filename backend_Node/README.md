# Printing House - backend

## Pokretanje u laboratoriji

Potreban je Node.js 22 i lokalno pokrenut MongoDB servis na adresi `mongodb://127.0.0.1:27017`.

```bash
npm ci
copy .env.example .env
npm run seed
npm start
```

Na macOS/Linux umesto komande `copy` koristi se:

```bash
cp .env.example .env
```

Server se pokreće na portu `4000`. Frontend se zasebno pokreće iz foldera `frontend` na portu `4200`.

## Konfiguracija

U `.env` je potrebno postaviti `JWT_SECRET`. Za slanje reset-linkova, PDF faktura i obaveštenja o javnim nabavkama unose se SMTP podaci. Primer svih promenljivih je u `.env.example`.

`.env` i `node_modules` se ne predaju niti čuvaju u Git-u. Pri odbrani je potrebno doneti popunjenu MongoDB bazu i folder `assets/fonts`, jer se font koristi za ispravan prikaz srpskih slova u PDF dokumentima.
