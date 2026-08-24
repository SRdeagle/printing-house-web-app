export default class Invoice {
  _id: string = ''
  brojFakture: string = ''
  stavke: InvoiceItem[] = []
  ukupanIznos: number = 0
  status: string = ''
  createdAt: string = ''
  klijent: InvoiceClient = new InvoiceClient()
  stamparija: InvoicePrinter = new InvoicePrinter()
}

export class InvoiceItem {
  _id: string = ''
  proizvod: string = ''
  nazivProizvoda: string = ''
  kolicina: number = 0
  ukupanIznos: number = 0
  tekstZaStampu: string = ''
  slikaZaStampu: string = ''
}

export class InvoiceClient {
  korisnickoIme: string = ''
  ime: string = ''
  prezime: string = ''
}

export class InvoicePrinter {
  institucija: {
    naziv: string
    grad: string
  } = { naziv: '', grad: '' }
}
