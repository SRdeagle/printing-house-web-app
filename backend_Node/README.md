# Printing House - backend

## Pokretanje u laboratoriji

Potreban je Node.js 22 i lokalno pokrenut MongoDB servis na adresi `mongodb://127.0.0.1:27017`.

```bash
npm ci
copy .env.example .env
npm run seed:defense
npm start
```

Na macOS/Linux umesto komande `copy` koristi se:

```bash
cp .env.example .env
```

Server se pokreće na portu `4000`. Frontend se zasebno pokreće iz foldera `frontend` na portu `4200`.

## Konfiguracija

U `.env` je potrebno postaviti `JWT_SECRET`. Za slanje reset-linkova, PDF faktura i obaveštenja o javnim nabavkama unose se SMTP podaci. Primer svih promenljivih je u `.env.example`.

Komanda `npm run seed:defense` briše samo kolekcije baze `printing_house` i zatim formira demonstracionu bazu sa nalozima iz `../DEFENSE_ACCOUNTS.md`. Ona uključuje porudžbine u svim statusima i višestavkovnu javnu nabavku.

Fizičko lice završava korpu putem testnog plaćanja karticom. Za uspešan test može se koristiti Visa broj `4242 4242 4242 4242`, CVC `123` i bilo koji budući datum u formatu `MM/GG`. Broj kartice se ne čuva u bazi.

Podrazumevano je uključen lokalni test-mod, koji ne zavisi od mreže niti naloga i pogodan je za odbranu. Ako je potreban Stripe Test Mode, u `.env` se postavlja `PAYMENT_PROVIDER=stripe` i odgovarajući `STRIPE_SECRET_KEY`; tada backend šalje testnu transakciju Stripe-u, bez čuvanja podataka kartice.

`.env` i `node_modules` se ne predaju niti čuvaju u Git-u. Pri odbrani je potrebno doneti popunjenu MongoDB bazu i folder `assets/fonts`, jer se font koristi za ispravan prikaz srpskih slova u PDF dokumentima.
