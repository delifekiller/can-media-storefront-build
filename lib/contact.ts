const telegramPhoneNumber = '12137298913'

export function createTelegramLink() {
  return `https://t.me/+${telegramPhoneNumber}`
}

export function createWhatsAppLink(productTitle?: string) {
  const phoneNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '')
  const message = productTitle
    ? `Merhaba CAN MEDIA, @cankay4 üzerinden ulaşıyorum. ${productTitle} hakkında bilgi alabilir miyim?`
    : 'Merhaba CAN MEDIA, @cankay4 üzerinden size ulaşıyorum.'
  const destination = phoneNumber ? `https://wa.me/${phoneNumber}` : 'https://wa.me/'
  return `${destination}?text=${encodeURIComponent(message)}`
}
