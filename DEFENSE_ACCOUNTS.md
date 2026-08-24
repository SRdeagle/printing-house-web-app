# Demo nalozi za odbranu

Svi aktivni nalozi imaju lozinku: `Demo#123`

| Korisničko ime | Tip naloga | E-mail | Namena |
|---|---|---|---|
| `admin` | administrator | `admin@printinghouse.test` | zahtevi, nalozi, kategorije i statistike |
| `pera` | klijent - fizičko lice | `aleksandarbrozek@gmail.com` | reset lozinke i prijem PDF fakture e-mailom |
| `mila` | klijent - fizičko lice | `mila@primer.test` | korpa, isporučena faktura i ocena proizvoda |
| `zeta_doo` | klijent - pravno lice | `zeta@primer.test` | javne nabavke i izveštaji |
| `copy_studio` | štamparija | `copy@primer.test` | mali formati i ponuda za nabavku |
| `pixel_print` | štamparija | `pixel@primer.test` | veliki formati i fakture |
| `art_press` | štamparija | `art@primer.test` | kreativne štampe i fakture |
| `nova_firma` | pravno lice, na čekanju | `nova@primer.test` | odobravanje registracije preko administratora |

Fajl `.env` se ne predaje jer sadrži tajne podatke. Na računaru za odbranu napravi ga iz `.env.example`, a zatim unesi svoj Gmail SMTP nalog ako želiš da pokažeš slanje e-maila.
