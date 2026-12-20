// Looks for common warning signs of fraud in a message (English, Hinglish and Hindi).
// It can never say a message is safe: it only reports signs it recognises.

export const SIGNS = [
  { id: 'arrest', weight: 3, title: 'Threatens arrest or a legal case', hi: 'गिरफ़्तारी या केस की धमकी',
    why: 'Police and government agencies do not arrest people over a phone or video call. “Digital arrest” does not exist.',
    patterns: [/digital\s*arrest/i, /arrest\s*warrant/i, /(you|aap).{0,40}(arrest|giraftar)/i, /(cbi|narcotics|customs|ed|police|trai).{0,60}(case|arrest|complaint|fir|warrant|parcel)/i, /money\s*laundering/i, /गिरफ्तार|गिरफ़्तार|वारंट/] },
  { id: 'otp', weight: 3, title: 'Asks for an OTP, PIN, CVV or password', hi: 'OTP, PIN या पासवर्ड माँगा गया है',
    why: 'No bank or company needs these from you. A UPI PIN is only for sending money, never for receiving it.',
    patterns: [/(share|send|tell|enter|bata|batao|bhej)\w*.{0,30}\b(otp|pin|cvv|password)\b/i, /\b(otp|pin|cvv)\b.{0,30}(share|send|bata|bhej|tell)/i, /(upi\s*pin).{0,40}(receive|refund|cashback)/i, /(receive|refund|cashback).{0,40}(upi\s*pin)/i, /(ओटीपी|पिन|पासवर्ड|otp|pin|cvv).{0,30}(बताएं|बताएँ|बताइए|भेजें|भेजिए|साझा)/i] },
  { id: 'block', weight: 2, title: 'Says an account, SIM, KYC or power will be cut off', hi: 'खाता, SIM या बिजली बंद होने की धमकी',
    why: 'Sudden deadlines push you to act before checking. Contact the company using the number on its official site or your card.',
    patterns: [/(account|a\/c|sim|card|kyc|pan|electricity|power|bijli|number|wallet|fastag).{0,60}(block|suspend|deactivat|disconnect|expir|freez|close|band)/i, /(update|complete|verify).{0,20}(your\s*)?kyc/i, /(खाता|सिम|बिजली|कार्ड|केवाईसी).{0,40}(बंद|ब्लॉक|कट)/] },
  { id: 'prize', weight: 2, title: 'Promises a prize, lottery, refund or cashback', hi: 'इनाम, लॉटरी या रिफंड का लालच',
    why: 'You cannot win a draw you did not enter, and real refunds do not need a payment or PIN from you.',
    patterns: [/(won|winner|jeet|jeeta|selected).{0,50}(lottery|prize|reward|lucky|crore|lakh|gift)/i, /lottery|lucky\s*draw|kbc/i, /(claim).{0,30}(refund|reward|prize|cashback)/i, /लॉटरी|इनाम|पुरस्कार/] },
  { id: 'job', weight: 3, title: 'Easy earnings or a task job', hi: 'घर बैठे आसान कमाई का ऑफ़र',
    why: 'Paid “like / review / rating” tasks usually pay a little first and then ask you to deposit money.',
    patterns: [/(part[\s-]*time|work\s*from\s*home|ghar\s*baithe).{0,80}(earn|income|salary|₹|rs\.?|kama)/i, /(earn|kamaye|kamao).{0,30}(daily|per\s*day|rozana|din)/i, /(like|review|rate|rating|subscribe).{0,40}(videos?|hotels?|products?).{0,40}(earn|paid|₹|rs)/i, /घर बैठे.{0,40}(कमा|काम)/] },
  { id: 'invest', weight: 3, title: 'Guaranteed or unusually high returns', hi: 'गारंटीड या बहुत ज़्यादा मुनाफ़े का दावा',
    why: 'No genuine investment can guarantee high returns. Check the firm is registered with SEBI before sending money.',
    patterns: [/(guaranteed|assured|fixed|sure[\s-]*shot).{0,30}(return|profit|income)/i, /(double|triple)\s*(your\s*)?(money|investment)/i, /(stock|trading|crypto|ipo).{0,50}(tips|group|vip|signal)/i, /पैसा.{0,15}(डबल|दोगुना)|गारंटी.{0,20}मुनाफ/] },
  { id: 'fee', weight: 2, title: 'Asks you to pay a fee to release money, a parcel or a job', hi: 'पैसे पाने से पहले फ़ीस माँगी गई है',
    why: 'Advance fees are the core of many frauds. Money owed to you does not require you to pay first.',
    patterns: [/(pay|send|deposit|transfer).{0,40}(fee|charge|tax|deposit).{0,60}(release|receive|claim|deliver|confirm)/i, /(processing|registration|clearance|customs|redelivery|refundable)\s*(fee|charge|deposit)/i, /(प्रोसेसिंग|रजिस्ट्रेशन).{0,10}(फीस|शुल्क)/] },
  { id: 'link', weight: 2, title: 'Contains a shortened link, raw address or app file', hi: 'संदिग्ध लिंक या ऐप फ़ाइल',
    why: 'Do not open it. An .apk sent by message can take over your phone and read your OTPs.',
    patterns: [/\b(bit\.ly|tinyurl\.com|cutt\.ly|t\.co|is\.gd|rb\.gy|shorturl\.at|wa\.me)\/\S+/i, /https?:\/\/\d{1,3}(\.\d{1,3}){3}/i, /\.apk\b/i, /https?:\/\/[^\s/]+\.(xyz|top|icu|click|loan|buzz|cfd|sbs)\b/i] },
  { id: 'remote', weight: 3, title: 'Asks you to install a screen-sharing app', hi: 'स्क्रीन शेयर करने वाला ऐप इंस्टॉल कराने को कहा है',
    why: 'Screen-sharing lets a stranger see your OTPs and control your banking apps.',
    patterns: [/any\s*desk|team\s*viewer|quick\s*support|screen\s*shar/i, /स्क्रीन शेयर/] },
  { id: 'secret', weight: 2, title: 'Tells you to keep it secret or stay on the call', hi: 'किसी को न बताने या कॉल पर बने रहने को कहा है',
    why: 'Fraudsters isolate you so nobody can stop you. Hang up and talk to someone you trust.',
    patterns: [/(do\s*not|don'?t|mat)\s*(tell|inform|disclose|batana|bataye)/i, /(stay|remain)\s*on\s*(the\s*)?(call|line|video)/i, /keep\s*(this\s*)?(confidential|secret)/i, /किसी को (न|मत) बता/] },
  { id: 'urgent', weight: 1, title: 'Pressures you to act immediately', hi: 'तुरंत कार्रवाई का दबाव',
    why: 'Urgency is used to stop you from checking.',
    patterns: [/\b(immediately|urgent(ly)?|within\s*\d+\s*(hours?|hrs?|minutes?|mins?)|today\s*only|last\s*chance|turant|abhi)\b/i, /तुरंत|आज ही|अभी/] },
  { id: 'family', weight: 3, title: 'A relative or friend suddenly needs money from a new number', hi: 'नए नंबर से किसी अपने के नाम पर पैसे माँगे गए हैं',
    why: 'Call the person on their old number, or ask something only they would know. Voices can be faked.',
    patterns: [/(mom|mum|dad|papa|mummy|beta|bhai).{0,60}(new\s*number|naya\s*number)/i, /(new|naya)\s*number.{0,80}(money|paise|transfer|send|bhej)/i, /(accident|hospital|police).{0,60}(send|transfer|bhej).{0,20}(money|paise|₹|rs)/i] },
];

// Warnings such as "Never share your OTP with anyone" are standard in genuine messages, so they
// are removed before matching. Each only reaches the end of its clause.
const SAFETY_WARNINGS = [
  /\b(do\s*not|don'?t|never)\s+(share|disclose|send|tell|reveal)\b[^.!?,;।]*\b(otp|pin|cvv|password|it|this)\b[^.!?,;।]*/gi,
  /[^.!?,;।]*(otp|pin|cvv|password|ओटीपी|पिन|पासवर्ड)[^.!?,;।]*(\sन|मत|नहीं|\bmat|\bna)\s*(बता|साझा|दें|भेज|share|bata|bhej)[^.!?,;।]*/gi,
  /[^.!?,;।]*(otp|pin|cvv|password|ओटीपी|पिन|पासवर्ड)[^.!?,;।]*(साझा|शेयर|share)\s*(न|ना|नहीं|मत|mat|na)(?![a-z])[^.!?,;।]*/gi,
];

export function analyse(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  const cleaned = SAFETY_WARNINGS.reduce((s, re) => s.replace(re, ' '), t);
  const found = SIGNS.filter((s) => s.patterns.some((p) => p.test(cleaned)));
  const score = found.reduce((n, s) => n + s.weight, 0);
  const level = !t ? 'empty' : score >= 4 ? 'high' : score >= 2 ? 'some' : 'none';
  return { level, score, found };
}
