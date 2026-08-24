# Projekat PIA 2025/26 - Printing House

Strukturisana Markdown verzija dokumenta `postavka.pdf`. Originalni PDF ostaje merodavan izvor, a ovaj fajl služi za lakše čitanje i pretragu zahteva.

## Cilj

Napraviti veb sistem **Printing House**, platformu za štamparije koja omogućava upravljanje resursima i praćenje aktivnosti korisnika.

Uloge u sistemu:

- klijent - fizičko lice;
- klijent - pravno lice;
- štamparija;
- administrator.

## Tehnologije

Dozvoljena opcija koja se koristi u ovom projektu:

- Angular 20 frontend;
- Express + NodeJS backend;
- MongoDB nerelaciona baza.

Verzije treba proveriti na sajtu predmeta. Baza se inicijalno kreira i puni nezavisno od aplikacije.

## Autentifikacija i registracija

- Svi korisnici se prijavljuju korisničkim imenom i lozinkom.
- Pogrešna prijava mora dati odgovarajuću poruku.
- Klijenti i štampari koriste javnu formu za prijavu.
- Administrator ima posebnu, nejavnu rutu za prijavu.
- Novi administrator se ne registruje kroz aplikaciju.
- Lozinka ima 8-12 karaktera, počinje slovom i sadrži veliko slovo, broj i specijalni znak. U bazi se čuva kriptovana.
- Zaboravljena lozinka: korisnik unosi korisničko ime ili e-mail i dobija privremeni link za novu lozinku. Link traje 5 minuta.

### Podaci pri registraciji

Fizičko lice unosi:

- jedinstveno korisničko ime;
- lozinku;
- ime i prezime;
- telefon;
- jedinstveni e-mail;
- profilnu sliku.

Pravno lice i štamparija dodatno unose naziv institucije, adresu sedišta, matični broj i PIB. Matični broj ima tačno 8 cifara i jedinstven je. PIB ima 9 cifara, jedinstven je i ne počinje nulom. Ime i prezime se odnose na odgovorno lice institucije.

Registracija kreira zahtev koji administrator odobrava ili odbacuje. Profilna slika se bira kroz FileUpload prozor, prihvata JPG/PNG/GIF, dimenzija je 100x100 do 250x250 px. Bez slike se koristi `default_profile_image.jpg`.

## Početna strana za neregistrovanog korisnika

- prikaz ukupnog broja registrovanih štamparija;
- TOP 5 proizvoda prema broju lajkova;
- pretraga po nazivu i/ili kategoriji;
- kategorije u izboru imaju samo aktivne proizvode na stanju;
- rezultati su u tabeli sa dugmetom **Detalji**;
- sortiranje po nazivu rastuće/opadajuće pritiskom na zaglavlje kolone;
- detalji proizvoda: naziv, štamparija, grad, broj lajkova/dislajkova i galerija (glavna + najviše 3 dodatne slike);
- izbor slike iz galerije pamti se u cookie-ju pregledača.

## Klijent

### Profil i narudžbine

- pregled i izmena ličnih podataka, bez promene korisničkog imena;
- promena profilne slike;
- tabela prethodnih i aktivnih narudžbina, uz sortiranje;
- tabela sadrži ID fakture, štampariju, grad, naručene proizvode i količine, ukupan iznos i opcioni otkaz;
- otkaz je dozvoljen samo kada je status `naručeno` i štampa nije započeta.

Tok statusa je:

```text
naručeno -> [plaćeno] -> u štampi -> isporučeno -> primljeno
```

Status `plaćeno` je potreban samo ako se radi spoljno test plaćanje.

### Pretraga, detalji i priprema proizvoda

- klijent pretražuje naziv/kategoriju kao javni korisnik;
- prošireni detalji sadrže opis, cenu po komadu, boju, vrste štampe, maksimalne dimenzije i dodatnu cenu po komadu;
- prikazuje se mapa lokacije štamparije;
- dugme **Dalje** vodi na pripremu proizvoda;
- u pripremi se unosi tekst ili JPG/PNG/GIF slika i prikazuje preko slike proizvoda (HTML5 Canvas ili CSS preklapanje);
- unos količine i dugmad **Dodaj u korpu**, **Poništi** i **Nazad**;
- proizvodi bez lagera ne pojavljuju se u pretrazi;
- pri nedovoljnom lageru prikazuje se poruka „Nema dovoljno proizvoda trenutno na stanju“.

### E-korpa i fakture

- korpa je grupisana po štamparijama;
- za stavku se vide naziv, količina, tip štampe i ukupna cena;
- potvrdom se pravi jedna faktura po štampariji;
- bez servisa plaćanja faktura počinje u statusu `naručeno`;
- formirane fakture treba dostaviti klijentu kao PDF na e-mail;
- opciono se implementira besplatan servis plaćanja (Stripe Test Mode ili PayPal Sandbox).

### Pravno lice i javne nabavke

- ima posebnu stranicu **Javne nabavke**;
- pri potvrdi korpe ne nastaju fakture, već poziv za ponude;
- licitacija traje 10 minuta;
- štamparije dobijaju e-mail o otvorenoj licitaciji;
- po isteku roka bira se najniža kompletna ponuda sa dovoljnim lagerom;
- pobednik dobija nabavku, proizvodi se fakturišu, a narudžbina ima status `u štampi`.

Nije obavezan poseban tajmer u bazi, WebSocket ili background job. Pri sledećoj prijavi pravnog lica može se proveriti rok i zaključiti ponude.

### Arhiva i ocene

- prikazuju se isporučeni i primljeni proizvodi;
- klijent može promeniti `isporučeno` u `primljeno`;
- sortiranje po datumu, nazivu, količini i štampariji;
- za primljen proizvod klijent ostavlja like/dislike i komentar;
- na detalju proizvoda se prikazuju broj lajkova/dislajkova i poslednjih pet komentara;
- sopstveni komentar klijenta ima diskretnu narandžastu ivicu.

## Štamparija

- profil i promena profilne slike;
- unos proizvoda i dodatnih usluga štampe u postojeće kategorije/potkategorije;
- pri unosu proizvoda se dodaje cena, lager, relevantni podaci i slike;
- za postojeći proizvod se može menjati količina na lageru;
- podržan je unos lager liste iz JSON fajla, a nakon uvoza se dodaju slike;
- za fizička lica dozvoljeni su prelazi `naručeno -> u štampi -> isporučeno`;
- za pravna lica štamparija šalje jednu kompletnu ponudu po javnoj nabavci;
- nakon licitacije pravno lice dobija PDF izveštaj o svim ponudama i pobedničkoj ponudi.

Preddefinisane kategorije su:

- štampa malih formata;
- štampa velikih formata;
- kreativne štampe.

## Administrator

- pregled, ažuriranje i brisanje naloga;
- odobravanje/odbijanje zahteva za registraciju;
- dodavanje kategorija i potkategorija;
- statistike kao grafikoni:
  - opadajuća lista štamparija sa najvećim prometom u poslednja 3 meseca - bar grafikon;
  - najčešće naručivani proizvodi u poslednjem mesecu prema količini/udelu - pie grafikon;
  - trend ocena proizvoda kroz vreme - line grafikon, uz mogućnost isključivanja proizvoda iz prikaza.

## Opšti zahtevi

- validacija nekorektnog unosa na klijentu i serveru;
- uniforman CSS izgled;
- svaka stranica ima meni, header i footer;
- povratak na početni ekran sa korisničkim opcijama;
- link za odjavu na svim relevantnim ekranima;
- responsive dizajn za manje i veće ekrane;
- testiranje u najmanje tri standardna pregledača.

## Odbrana i predaja

PDF **ne propisuje poseban format elektronske predaje** (npr. zip fajl, platformu ili spisak fajlova za upload).

Propisano je sledeće:

- projekat se brani uživo u laboratorijama ETF-a;
- kandidat mora samostalno da instalira programe potrebne za rad rešenja ako nisu prisutni u laboratoriji;
- kandidat mora razumeti projekat, njegove nedostatke i moguća rešenja;
- kandidat odgovara na pitanja iz tematike projekta;
- na odbranu se donosi MongoDB baza popunjena sa dovoljno podataka za prikaz svih funkcionalnosti;
- bez dovoljno popunjene baze sledi kazna od **-5 poena**;
- projekat se može braniti u roku sa pismenim ispitom ili kasnijim rokovima;
- na odbranu se može izaći samo jednom;
- nastavnici mogu proveravati sličnost projekata automatski i ručno.

Korišćenje AI alata za pomoć pri dizajnu veb strana je dozvoljeno. Dodatne biblioteke za PDF, automatsko slanje e-maila i statistike su dozvoljene i poželjne. Zato je korišćenje `chart.js` u ovom projektu u skladu sa postavkom.

## Prilog 1 - JSON uvoz proizvoda

Format sadrži podatke o štampariji i listu proizvoda. Svaki proizvod ima najmanje:

```json
{
  "sifra": "PR-001",
  "naziv": "Pamucna Polo Majica",
  "opis": "Opis proizvoda",
  "kategorija": "Kreativne štampe",
  "potkategorija": "Štampa na majicama",
  "jedinicnaCena": 1200.0,
  "kolicinaNaLageru": 150,
  "dostupneBoje": ["Bela", "Crna"],
  "slikaUrl": "",
  "dodatneSlike": [],
  "uslugeStampe": [
    {
      "idUsluge": "USL-01",
      "tipStampe": "Direktna štampa na tekstil (DTG)",
      "dodatnaCenaPoKomadu": 350.0,
      "maxSirinaMm": 300,
      "maxVisinaMm": 400
    }
  ]
}
```

U originalnom prilogu su data tri primera: pamučna polo majica, keramička šolja 330 ml i promotivni roll-up baner 85x200 cm.
