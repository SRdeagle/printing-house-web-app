export interface PaymentDetails {
  cardType: string
  cardNumber: string
  cvc: string
  expiry: string
}

export interface PaymentResult {
  successful: boolean
  message?: string
}

export class PaymentService {
  private isValidTestCard(payment: PaymentDetails) {
    const cardNumber = String(payment.cardNumber ?? '').replace(/\s|-/g, '')
    const cvc = String(payment.cvc ?? '')
    const expiry = String(payment.expiry ?? '')

    if (!['visa', 'mastercard', 'dina'].includes(payment.cardType) || !/^\d{13,19}$/.test(cardNumber) || !/^\d{3,4}$/.test(cvc) || !/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return false

    let sum = 0
    let shouldDoubleDigit = false
    for (let index = cardNumber.length - 1; index >= 0; index--) {
      let digit = Number(cardNumber[index])
      if (shouldDoubleDigit) {
        digit *= 2
        if (digit > 9) digit -= 9
      }
      sum += digit
      shouldDoubleDigit = !shouldDoubleDigit
    }

    if (sum % 10 !== 0) return false

    const [month, year] = expiry.split('/').map(Number)
    return new Date(2000 + year, month, 1) > new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  }

  async process(payment: PaymentDetails, amount: number): Promise<PaymentResult> {
    if (!this.isValidTestCard(payment)) {
      return { successful: false, message: 'Podaci platne kartice nisu ispravni ili je kartica istekla.' }
    }

    if (process.env.PAYMENT_PROVIDER !== 'stripe') return { successful: true }

    const secretKey = process.env.STRIPE_SECRET_KEY
    if (!secretKey) return { successful: false, message: 'Stripe test ključ nije podešen.' }

    try {
      const [month, year] = payment.expiry.split('/').map(Number)
      const body = new URLSearchParams({
        amount: String(Math.round(amount)),
        currency: 'rsd',
        confirm: 'true',
        'payment_method_data[type]': 'card',
        'payment_method_data[card][number]': payment.cardNumber.replace(/\s|-/g, ''),
        'payment_method_data[card][exp_month]': String(month),
        'payment_method_data[card][exp_year]': String(2000 + year),
        'payment_method_data[card][cvc]': payment.cvc
      })
      const response = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(10_000)
      })

      if (!response.ok) return { successful: false, message: 'Stripe test plaćanje nije uspešno izvršeno.' }

      const result = await response.json() as { status?: string }
      return result.status === 'succeeded'
        ? { successful: true }
        : { successful: false, message: 'Stripe test plaćanje nije uspešno izvršeno.' }
    } catch (_error) {
      return { successful: false, message: 'Stripe test servis trenutno nije dostupan.' }
    }
  }
}
