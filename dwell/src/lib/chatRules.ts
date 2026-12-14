// A friendly early warning while typing. The real check is in the database (send_message), which also keeps a record.
export function chatHint(text: string, paid: boolean): string | null {
  const t = text.toLowerCase();
  const squash = t.replace(/[^a-z0-9]/g, '');
  if (/(\+?\d[\s().-]*){10,}/.test(t) || /((zero|one|two|three|four|five|six|seven|eight|nine)\W*){7,}/.test(t) || /\S+\s*(@|\(at\)|\[at\])\s*\S+/.test(t) || /https?:\/\/|www\.|\.(com|ng|net|org|io|co|me|ly)\b/.test(t) || /(whatsapp|whatsap|watsap|telegram|instagram|snapchat|facebook|wechat)/.test(squash) || /\b(dm me|call me|text me|ring me|my number|my digits|my contact|reach me on|hit me up|inbox me)\b/.test(t))
    return 'Phone numbers, emails, links and social accounts cannot be shared here.';
  if (/\b(cash|bank transfer|transfer to|account number|acct|opay|palmpay|moniepoint|kuda|paystack|flutterwave|bitcoin|usdt|gift ?card)\b/.test(t) || /\bpay (me )?(outside|directly|offline|in person|on arrival|at the house|physically|later)\b/.test(t))
    return 'Payment must happen on Dwell, not outside it.';
  if (!paid && /\b(meet|meeting|meet up|see you|come over|visit|inspect|inspection|viewing|link up|come and see|pick up the key|hand ?over)\b/.test(t))
    return 'Pay on Dwell first. After your payment is held you can arrange to see the place.';
  return null;
}
