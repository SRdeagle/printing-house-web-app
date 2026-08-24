"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bcrypt = __importStar(require("bcrypt"));
const mongoose_1 = __importDefault(require("mongoose"));
const korisnik_1 = __importDefault(require("../src/models/korisnik"));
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
];
async function seedDatabase() {
    await mongoose_1.default.connect('mongodb://127.0.0.1:27017/printing_house');
    for (const podaci of korisnici) {
        const postoji = await korisnik_1.default.exists({ korisnickoIme: podaci.korisnickoIme });
        if (postoji) {
            console.log(`Korisnik ${podaci.korisnickoIme} već postoji.`);
            continue;
        }
        const lozinkaHash = await bcrypt.hash(podaci.lozinka, 10);
        await korisnik_1.default.create({
            ...podaci,
            lozinkaHash,
            status: 'active'
        });
        console.log(`Dodat je korisnik ${podaci.korisnickoIme}.`);
    }
    await mongoose_1.default.disconnect();
    console.log('Početni korisnici su uspešno uneti.');
}
seedDatabase().catch(async (err) => {
    console.error('Greška pri unosu početnih korisnika:', err);
    await mongoose_1.default.disconnect();
    process.exit(1);
});
