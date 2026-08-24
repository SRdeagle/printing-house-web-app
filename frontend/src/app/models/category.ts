export default class Category {
  _id: string = ''
  naziv: string = ''
  potkategorije: { naziv: string }[] = []
}
