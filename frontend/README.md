# Printing House - frontend

## Pokretanje

Potrebni su Node.js 22 i pokrenut backend na `http://localhost:4000`.

```bash
npm ci
npm start
```

Aplikacija je dostupna na `http://localhost:4200`.

## Provera pre odbrane

```bash
npm run build
```

Testirati početnu stranu, prijavu, korpu, fakture, panel štamparije, javne nabavke i administratorski panel. Za mobilni prikaz u Chrome DevTools otvoriti Device Toolbar (`Ctrl + Shift + M` na Windows-u) i proveriti najmanje jedan telefon i tablet.

`node_modules` i `dist` se ne prenose; na drugom računaru se instaliraju naredbom `npm ci`.
