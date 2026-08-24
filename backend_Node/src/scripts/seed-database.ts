import * as bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import KorisnikModel from '../models/korisnik'
import CategoryModel from '../models/kategorija'
import ProductModel from '../models/proizvod'

const korisnici = [
  {
    korisnickoIme: 'admin',
    lozinka: 'Admin#123',
    ime: 'Ana',
    prezime: 'Administrator',
    telefon: '0111111111',
    email: 'admin@printinghouse.rs',
    uloga: 'admin'
  },
  {
    korisnickoIme: 'pera',
    lozinka: 'Pera#123',
    ime: 'Petar',
    prezime: 'Petrović',
    telefon: '0611111111',
    email: 'pera@example.com',
    uloga: 'klijent_fizicko'
  },
  {
    korisnickoIme: 'ana_stampa',
    lozinka: 'Ana#1234',
    ime: 'Ana',
    prezime: 'Jovanović',
    telefon: '0622222222',
    email: 'ana@copystudio.rs',
    uloga: 'stampar',
    institucija: {
      naziv: 'Copy Studio',
      adresa: 'Kumanovska 1',
      grad: 'Beograd',
      maticniBroj: '12345678',
      pib: '123456789'
    }
  }
]

const initialCategories = [
  {
    naziv: 'Vizit karte',
    potkategorije: [{ naziv: 'Jednostrane' }, { naziv: 'Dvostrane' }]
  },
  {
    naziv: 'Flajeri',
    potkategorije: [{ naziv: 'A6' }, { naziv: 'A5' }, { naziv: 'A4' }]
  },
  {
    naziv: 'Posteri',
    potkategorije: [{ naziv: 'A3' }, { naziv: 'A2' }]
  }
]

async function seedDatabase() {
  await mongoose.connect('mongodb://127.0.0.1:27017/printing_house')

  for (const podaci of korisnici) {
    const postoji = await KorisnikModel.exists({ korisnickoIme: podaci.korisnickoIme })
    if (postoji) {
      console.log(`Korisnik ${podaci.korisnickoIme} već postoji.`)
      continue
    }

    const lozinkaHash = await bcrypt.hash(podaci.lozinka, 10)
    await KorisnikModel.create({
      ...podaci,
      lozinkaHash,
      status: 'active'
    })
    console.log(`Dodat je korisnik ${podaci.korisnickoIme}.`)
  }

  for (const category of initialCategories) {
    await CategoryModel.updateOne(
      { naziv: category.naziv },
      { $setOnInsert: category },
      { upsert: true }
    )
  }

  const printer = await KorisnikModel.findOne({ korisnickoIme: 'ana_stampa' })

  if (!printer) {
    throw new Error('Test štamparija nije pronađena.')
  }

  const initialProducts = [
    {
      stamparija: printer._id,
      sifra: 'VK-001',
      naziv: 'Vizit karta Standard',
      opis: 'Dvostrana vizit karta na mat papiru.',
      kategorija: 'Vizit karte',
      potkategorija: 'Dvostrane',
      jedinicnaCena: 12,
      kolicinaNaLageru: 500,
      dostupneBoje: ['Bela', 'Crna'],
      uslugeStampe: [
        { idUsluge: 'digital', tipStampe: 'Digitalna štampa', dodatnaCenaPoKomadu: 2, maxSirinaMm: 90, maxVisinaMm: 50 }
      ],
      aktivan: true
    },
    {
      stamparija: printer._id,
      sifra: 'FL-001',
      naziv: 'Flajer A5 u boji',
      opis: 'Flajer A5 formata, obostrana štampa u punom koloru.',
      kategorija: 'Flajeri',
      potkategorija: 'A5',
      jedinicnaCena: 18,
      kolicinaNaLageru: 1000,
      dostupneBoje: ['Bela'],
      uslugeStampe: [
        { idUsluge: 'digital', tipStampe: 'Digitalna štampa', dodatnaCenaPoKomadu: 3, maxSirinaMm: 210, maxVisinaMm: 148 }
      ],
      aktivan: true
    },
    {
      stamparija: printer._id,
      sifra: 'PO-001',
      naziv: 'Poster A3',
      opis: 'Poster A3 formata na sjajnom papiru.',
      kategorija: 'Posteri',
      potkategorija: 'A3',
      jedinicnaCena: 250,
      kolicinaNaLageru: 50,
      dostupneBoje: ['Bela'],
      uslugeStampe: [
        { idUsluge: 'large-format', tipStampe: 'Štampa velikog formata', dodatnaCenaPoKomadu: 50, maxSirinaMm: 420, maxVisinaMm: 297 }
      ],
      aktivan: true
    }
  ]

  for (const product of initialProducts) {
    const { uslugeStampe, ...productData } = product

    await ProductModel.updateOne(
      { stamparija: product.stamparija, sifra: product.sifra },
      { $setOnInsert: productData, $set: { uslugeStampe } },
      { upsert: true }
    )
  }

  await mongoose.disconnect()
  console.log('Početni korisnici i katalog su uspešno uneti.')
}

seedDatabase().catch(async (err) => {
  console.error('Greška pri unosu početnih korisnika:', err)
  await mongoose.disconnect()
  process.exit(1)
})
