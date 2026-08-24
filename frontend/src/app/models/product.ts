export default class Product {
  _id: string = ''
  sifra: string = ''
  naziv: string = ''
  opis: string = ''
  kategorija: string = ''
  potkategorija: string = ''
  jedinicnaCena: number = 0
  kolicinaNaLageru: number = 0
  dostupneBoje: string[] = []
  slikaUrl: string = ''
  dodatneSlike: string[] = []
  uslugeStampe: PrintService[] = []
  aktivan: boolean = true
  stamparija: PrinterInfo = new PrinterInfo()
}

export class PrinterInfo {
  institucija: {
    naziv: string
    adresa: string
    grad: string
  } = { naziv: '', adresa: '', grad: '' }
}

export class PrintService {
  idUsluge: string = ''
  tipStampe: string = ''
  dodatnaCenaPoKomadu: number = 0
  maxSirinaMm: number = 0
  maxVisinaMm: number = 0
}
