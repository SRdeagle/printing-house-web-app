export default class Cart {
  _id: string = ''
  klijent: string = ''
  stavke: CartItem[] = []
}

export class CartItem {
  _id: string = ''
  stamparija: CartPrinter | string = new CartPrinter()
  nazivProizvoda: string = ''
  boja: string = ''
  uslugaStampe: CartPrintService = new CartPrintService()
  kolicina: number = 0
  jedinicnaCena: number = 0
  tekstZaStampu: string = ''
  slikaZaStampu: string = ''
}

export class CartPrinter {
  _id: string = ''
  institucija: { naziv: string } = { naziv: '' }
}

export class CartPrintService {
  idUsluge: string = ''
  tipStampe: string = ''
  dodatnaCenaPoKomadu: number = 0
}
