import * as bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import CartModel from '../models/korpa'
import CategoryModel from '../models/kategorija'
import InvoiceModel from '../models/faktura'
import TenderModel from '../models/javna-nabavka'
import KorisnikModel from '../models/korisnik'
import RatingModel from '../models/ocena'
import ProductModel from '../models/proizvod'

const imagePaths = [
  '/uploads/products/product-1787562252230-532748.png',
  '/uploads/products/product-1787562252242-451232.png',
  '/uploads/products/product-1787562451284-551460.png',
  '/uploads/products/product-1787574452404-738830.png',
  '/uploads/products/product-1787574452413-515086.png'
]

const makeItem = (product: any, quantity: number, textForPrint = '') => {
  const service = product.uslugeStampe[0]
  return {
    proizvod: product._id, nazivProizvoda: product.naziv, boja: product.dostupneBoje[0],
    uslugaStampe: { idUsluge: service.idUsluge, tipStampe: service.tipStampe, dodatnaCenaPoKomadu: service.dodatnaCenaPoKomadu },
    kolicina: quantity, jedinicnaCena: product.jedinicnaCena,
    ukupanIznos: (product.jedinicnaCena + service.dodatnaCenaPoKomadu) * quantity,
    tekstZaStampu: textForPrint
  }
}

async function seedDefenseDatabase() {
  await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/printing_house')
  await Promise.all([CartModel.deleteMany({}), RatingModel.deleteMany({}), InvoiceModel.deleteMany({}), TenderModel.deleteMany({}), ProductModel.deleteMany({}), CategoryModel.deleteMany({}), KorisnikModel.deleteMany({})])

  const password = await bcrypt.hash('Demo#123', 10)
  const users = await KorisnikModel.create([
    { korisnickoIme: 'admin', lozinkaHash: password, ime: 'Ana', prezime: 'Administrator', telefon: '0111111111', email: 'admin@printinghouse.test', uloga: 'admin', status: 'active' },
    { korisnickoIme: 'pera', lozinkaHash: password, ime: 'Petar', prezime: 'Petrović', telefon: '0611111111', email: 'aleksandarbrozek@gmail.com', uloga: 'klijent_fizicko', status: 'active' },
    { korisnickoIme: 'mila', lozinkaHash: password, ime: 'Mila', prezime: 'Marković', telefon: '0622222222', email: 'mila@primer.test', uloga: 'klijent_fizicko', status: 'active' },
    { korisnickoIme: 'zeta_doo', lozinkaHash: password, ime: 'Nikola', prezime: 'Zarić', telefon: '0633333333', email: 'zeta@primer.test', uloga: 'klijent_pravno', status: 'active', institucija: { naziv: 'Zeta DOO', adresa: 'Bulevar kralja Aleksandra 73', grad: 'Beograd', maticniBroj: '12345678', pib: '123456789' } },
    { korisnickoIme: 'copy_studio', lozinkaHash: password, ime: 'Ana', prezime: 'Jovanović', telefon: '0644444444', email: 'copy@primer.test', uloga: 'stampar', status: 'active', institucija: { naziv: 'Copy Studio', adresa: 'Kumanovska 1', grad: 'Beograd', maticniBroj: '23456789', pib: '234567891' } },
    { korisnickoIme: 'pixel_print', lozinkaHash: password, ime: 'Marko', prezime: 'Ilić', telefon: '0655555555', email: 'pixel@primer.test', uloga: 'stampar', status: 'active', institucija: { naziv: 'Pixel Print', adresa: 'Bulevar Evrope 12', grad: 'Novi Sad', maticniBroj: '34567891', pib: '345678912' } },
    { korisnickoIme: 'art_press', lozinkaHash: password, ime: 'Jelena', prezime: 'Kostić', telefon: '0666666666', email: 'art@primer.test', uloga: 'stampar', status: 'active', institucija: { naziv: 'Art Press', adresa: 'Dušanova 18', grad: 'Niš', maticniBroj: '45678912', pib: '456789123' } },
    { korisnickoIme: 'nova_firma', lozinkaHash: password, ime: 'Sanja', prezime: 'Matić', telefon: '0677777777', email: 'nova@primer.test', uloga: 'klijent_pravno', status: 'pending', institucija: { naziv: 'Nova Firma DOO', adresa: 'Vojvode Stepe 22', grad: 'Beograd', maticniBroj: '56789123', pib: '567891234' } }
  ])
  const byUsername = Object.fromEntries(users.map((user) => [user.korisnickoIme, user])) as Record<string, any>

  await CategoryModel.create([
    { naziv: 'Štampa malih formata', potkategorije: [{ naziv: 'Vizit karte' }, { naziv: 'Flajeri' }] },
    { naziv: 'Štampa velikih formata', potkategorije: [{ naziv: 'Posteri' }, { naziv: 'Roll-up baneri' }] },
    { naziv: 'Kreativne štampe', potkategorije: [{ naziv: 'Majice' }, { naziv: 'Šolje' }] }
  ])

  const products = await ProductModel.create([
    { stamparija: byUsername.copy_studio._id, sifra: 'CS-001', naziv: 'Premium vizit karte', opis: 'Dvostrane vizit karte na mat papiru 350 g.', kategorija: 'Štampa malih formata', potkategorija: 'Vizit karte', jedinicnaCena: 18, kolicinaNaLageru: 500, dostupneBoje: ['Bela', 'Krem'], slikaUrl: imagePaths[0], dodatneSlike: [imagePaths[1]], uslugeStampe: [{ idUsluge: 'DIG', tipStampe: 'Digitalna štampa', dodatnaCenaPoKomadu: 2, maxSirinaMm: 90, maxVisinaMm: 50 }], aktivan: true },
    { stamparija: byUsername.copy_studio._id, sifra: 'CS-002', naziv: 'Flajer A5 u boji', opis: 'Promotivni flajer u punom koloru.', kategorija: 'Štampa malih formata', potkategorija: 'Flajeri', jedinicnaCena: 22, kolicinaNaLageru: 900, dostupneBoje: ['Bela'], slikaUrl: imagePaths[1], dodatneSlike: [imagePaths[2]], uslugeStampe: [{ idUsluge: 'DIG', tipStampe: 'Digitalna štampa', dodatnaCenaPoKomadu: 3, maxSirinaMm: 210, maxVisinaMm: 148 }], aktivan: true },
    { stamparija: byUsername.pixel_print._id, sifra: 'PP-001', naziv: 'Poster A3', opis: 'Poster na sjajnom papiru za unutrašnju upotrebu.', kategorija: 'Štampa velikih formata', potkategorija: 'Posteri', jedinicnaCena: 280, kolicinaNaLageru: 80, dostupneBoje: ['Bela'], slikaUrl: imagePaths[2], dodatneSlike: [imagePaths[3]], uslugeStampe: [{ idUsluge: 'LF', tipStampe: 'Štampa velikog formata', dodatnaCenaPoKomadu: 50, maxSirinaMm: 420, maxVisinaMm: 297 }], aktivan: true },
    { stamparija: byUsername.pixel_print._id, sifra: 'PP-002', naziv: 'Roll-up baner', opis: 'Prenosivi promotivni baner 85 x 200 cm.', kategorija: 'Štampa velikih formata', potkategorija: 'Roll-up baneri', jedinicnaCena: 6800, kolicinaNaLageru: 15, dostupneBoje: ['Bela'], slikaUrl: imagePaths[3], dodatneSlike: [], uslugeStampe: [{ idUsluge: 'LF', tipStampe: 'Štampa velikog formata', dodatnaCenaPoKomadu: 500, maxSirinaMm: 850, maxVisinaMm: 2000 }], aktivan: true },
    { stamparija: byUsername.art_press._id, sifra: 'AP-001', naziv: 'Pamučna majica', opis: 'Bela pamučna majica za personalizovanu štampu.', kategorija: 'Kreativne štampe', potkategorija: 'Majice', jedinicnaCena: 1250, kolicinaNaLageru: 120, dostupneBoje: ['Bela', 'Crna'], slikaUrl: imagePaths[4], dodatneSlike: [imagePaths[0]], uslugeStampe: [{ idUsluge: 'DTG', tipStampe: 'Direktna štampa na tekstil', dodatnaCenaPoKomadu: 350, maxSirinaMm: 300, maxVisinaMm: 400 }], aktivan: true },
    { stamparija: byUsername.art_press._id, sifra: 'AP-002', naziv: 'Keramička šolja', opis: 'Šolja zapremine 330 ml za personalizovan poklon.', kategorija: 'Kreativne štampe', potkategorija: 'Šolje', jedinicnaCena: 890, kolicinaNaLageru: 75, dostupneBoje: ['Bela'], slikaUrl: imagePaths[0], dodatneSlike: [], uslugeStampe: [{ idUsluge: 'SUB', tipStampe: 'Sublimaciona štampa', dodatnaCenaPoKomadu: 250, maxSirinaMm: 200, maxVisinaMm: 90 }], aktivan: true }
  ])
  const [cards, flyers, poster, banner, shirt, mug] = products
  const received = await InvoiceModel.create({ brojFakture: 'DEF-001', klijent: byUsername.pera._id, stamparija: byUsername.copy_studio._id, stavke: [makeItem(cards, 100, 'Konferencija 2026')], ukupanIznos: 2000, status: 'primljeno', istorijaStatusa: [{ status: 'naruceno', promenio: byUsername.pera._id }, { status: 'u_stampi', promenio: byUsername.copy_studio._id }, { status: 'isporuceno', promenio: byUsername.copy_studio._id }, { status: 'primljeno', promenio: byUsername.pera._id }] })
  await InvoiceModel.create([{ brojFakture: 'DEF-002', klijent: byUsername.mila._id, stamparija: byUsername.pixel_print._id, stavke: [makeItem(poster, 2)], ukupanIznos: 660, status: 'isporuceno', istorijaStatusa: [{ status: 'naruceno', promenio: byUsername.mila._id }, { status: 'u_stampi', promenio: byUsername.pixel_print._id }, { status: 'isporuceno', promenio: byUsername.pixel_print._id }] }, { brojFakture: 'DEF-003', klijent: byUsername.pera._id, stamparija: byUsername.art_press._id, stavke: [makeItem(mug, 3)], ukupanIznos: 3420, status: 'naruceno', istorijaStatusa: [{ status: 'naruceno', promenio: byUsername.pera._id }] }])
  await RatingModel.create([{ klijent: byUsername.pera._id, proizvod: cards._id, faktura: received._id, stavkaFakture: received.stavke[0]._id, glas: 'like', komentar: 'Odličan kvalitet i brza isporuka.' }])
  const posterReceived = await InvoiceModel.create({ brojFakture: 'DEF-004', klijent: byUsername.mila._id, stamparija: byUsername.pixel_print._id, stavke: [makeItem(poster, 4)], ukupanIznos: 1320, status: 'primljeno', istorijaStatusa: [{ status: 'naruceno', promenio: byUsername.mila._id }, { status: 'u_stampi', promenio: byUsername.pixel_print._id }, { status: 'isporuceno', promenio: byUsername.pixel_print._id }, { status: 'primljeno', promenio: byUsername.mila._id }] })
  await InvoiceModel.create([{ brojFakture: 'DEF-005', klijent: byUsername.zeta_doo._id, stamparija: byUsername.art_press._id, stavke: [makeItem(shirt, 10)], ukupanIznos: 16000, status: 'u_stampi', istorijaStatusa: [{ status: 'u_stampi', promenio: byUsername.art_press._id }] }, { brojFakture: 'DEF-006', klijent: byUsername.pera._id, stamparija: byUsername.pixel_print._id, stavke: [makeItem(banner, 1)], ukupanIznos: 7300, status: 'otkazano', istorijaStatusa: [{ status: 'naruceno', promenio: byUsername.pera._id }, { status: 'otkazano', promenio: byUsername.pera._id }] }])
  await RatingModel.create({ klijent: byUsername.mila._id, proizvod: poster._id, faktura: posterReceived._id, stavkaFakture: posterReceived.stavke[0]._id, glas: 'dislike', komentar: 'Dobar proizvod, ali bih volela deblji papir.' })
  await CartModel.create({ klijent: byUsername.mila._id, stavke: [{ ...makeItem(flyers, 50), stamparija: byUsername.copy_studio._id }, { ...makeItem(shirt, 1, 'Srećan rođendan!'), stamparija: byUsername.art_press._id }] })
  const tender = await TenderModel.create({ identifikator: 'JN-ODBRANA-001', klijent: byUsername.zeta_doo._id, stavke: [{ naziv: 'Promotivni flajer A5', kategorija: 'Štampa malih formata', potkategorija: 'Flajeri', boja: 'Bela', tipStampe: 'Digitalna štampa', kolicina: 300, tekstZaStampu: 'Sajam 2026' }, { naziv: 'Vizit karte za konferenciju', kategorija: 'Štampa malih formata', potkategorija: 'Vizit karte', boja: 'Bela', tipStampe: 'Digitalna štampa', kolicina: 100, tekstZaStampu: 'Konferencija 2026' }], zatvaraSe: new Date(Date.now() + 10 * 60 * 1000), status: 'otvorena' })
  await TenderModel.create({ identifikator: 'JN-ODBRANA-002', klijent: byUsername.zeta_doo._id, stavke: [{ naziv: 'Nerealizovana nabavka', kategorija: 'Kreativne štampe', potkategorija: 'Šolje', boja: 'Bela', tipStampe: 'Sublimaciona štampa', kolicina: 20 }], zatvaraSe: new Date(Date.now() - 60 * 60 * 1000), status: 'bez_ponude' })
  console.log(`Odbrambena baza je spremna. Aktivna nabavka: ${tender.identifikator}. Svi demo nalozi koriste lozinku Demo#123.`)
  await mongoose.disconnect()
}

seedDefenseDatabase().catch(async (error) => { console.error('Popunjavanje odbrambene baze nije uspelo:', error); await mongoose.disconnect(); process.exit(1) })
