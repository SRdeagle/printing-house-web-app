export default class Tender {
  _id: string = ''
  identifikator: string = ''
  stavke: TenderItem[] = []
  zatvaraSe: string = ''
  status: string = ''
  klijent: { institucija?: { naziv: string } } = {}
  ponude: TenderOffer[] = []
}

export class TenderItem {
  _id: string = ''
  naziv: string = ''
  kategorija: string = ''
  potkategorija: string = ''
  boja: string = ''
  tipStampe: string = ''
  kolicina: number = 1
  tekstZaStampu: string = ''
}

export class TenderOffer {
  _id: string = ''
  stamparija: string = ''
  ukupanIznos: number = 0
}
