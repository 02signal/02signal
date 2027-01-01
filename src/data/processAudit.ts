import { copy, type Lang } from "./site";

export const auditPaths = {
  et: "/et/protsessiaudit/",
  en: "/en/process-audit/",
  ru: "/ru/audit-processov/"
} as const;

export const auditCopy = {
  et: {
    title: "AI stardiplaan ja protsessiaudit väikeettevõttele | 02Signal",
    description: "Kas müüja aega võtab vastuse kirjutamine või lao kinnituse ootamine? Vaadake, kuidas valida esimene töö, kus AI-st oleks abi.",
    service: "Protsessiaudit",
    example: "Näide müügist",
    question: "„Kas kaup jõuab reedeks?“",
    draft: "Vastuse mustand",
    reply: "„Kontrollin laoseisu ja küsin vedajalt, millal kaup teele läheb. Siis saan tarneaja kinnitada.“",
    analysis: "Kuidas üht päringut analüüsime?",
    steps: [
      ["Kuhu aeg kulub?", "Vaatame koos müüjaga, kui sageli klient tarneaja kohta küsib. Kui kaua müüja ootab lao vastust ja kui kaua kirjutab kirja?"],
      ["Kes annab lubaduse?", "AI võib pakkuda sõnastuse. Müüja kontrollib laoseisu ja vedaja väljumisaega ning kinnitab kuupäeva ise."],
      ["Mida proovida?", "Kui aega võtab kirjutamine, proovige AI abil mustandit koostada. Kui ootate lao vastust, leppige esmalt kokku, kes laoseisu kinnitab."]
    ],
    scope: "Mida juht saab?",
    result: "Saate ülevaate korduvatest töödest ja põhjendatud soovituse, millest alustada. Plaanis on kirjas, mida edasi lükata, millised on järgmised sammud ja kui palju need võiksid maksta. Abivahendi ehitus on eraldi töö.",
    priceLink: "Vaata plaani ja hinda",
    ask: "Küsi stardiplaani kohta",
    contact: "Milline töö teie tiimis kordub?",
    guidance: "Kirjeldage tööd paari lausega. Jätke klientide nimed ja kirjad välja. Vormis saate valida ka teise teema. Päring ei kohusta teid ostma.",
    privacy: "Privaatsus",
    submit: "Ava päring e-postis"
  },
  en: {
    title: "AI start plan and process review for small businesses | 02Signal",
    description: "Does your sales team spend more time writing replies or waiting for the warehouse? See how to choose a first task for AI.",
    service: "Process review",
    example: "Sales example",
    question: "“Will my order arrive by Friday?”",
    draft: "Draft reply",
    reply: "“I’ll check our stock and ask the carrier when the order can ship. Then I can confirm the delivery date.”",
    analysis: "How do we review a customer request?",
    steps: [
      ["Where does the time go?", "We ask the sales team how often customers ask about delivery. How long do staff wait for a stock check? How long does it take to write the reply?"],
      ["Who makes the promise?", "AI can draft the message. The salesperson checks stock with the warehouse and dispatch times with the carrier before confirming a date."],
      ["What should you try first?", "If writing takes time, try an AI draft. If waiting takes longer, first agree who will confirm stock levels."]
    ],
    scope: "What do you get?",
    result: "We compare recurring tasks and recommend one to try first. Your plan explains why, what to put on hold, the next steps and a budget range. Building a tool is a separate service.",
    priceLink: "See the plan and price",
    ask: "Ask about the start plan",
    contact: "Which task does your team repeat?",
    guidance: "Describe the task in a sentence or two. Leave out customer names and emails. You can change the topic in the form. An enquiry does not place an order.",
    privacy: "Privacy policy in Estonian",
    submit: "Open enquiry in email"
  },
  ru: {
    title: "Аудит процессов и план внедрения ИИ для малого бизнеса | 02Signal",
    description: "На что у продавца уходит больше времени — на ответ клиенту или на ожидание сведений со склада? Посмотрите, как выбрать первую задачу для ИИ.",
    service: "Аудит процессов",
    example: "Пример из отдела продаж",
    question: "«Заказ доставят к пятнице?»",
    draft: "Черновик ответа",
    reply: "«Проверю, есть ли товар на складе, и уточню у перевозчика время отправки. После этого смогу подтвердить дату доставки».",
    analysis: "Как мы разбираем запрос клиента?",
    steps: [
      ["На что уходит время?", "Узнаём у продавца, как часто клиенты спрашивают о доставке. Сколько времени он ждёт ответа со склада и сколько пишет письмо?"],
      ["Кто называет дату?", "ИИ может составить черновик. Продавец проверяет наличие товара, уточняет время отправки у перевозчика и сам подтверждает дату."],
      ["С чего начать?", "Если долго писать ответ, поручите ИИ подготовить черновик. Если дольше ждать ответа со склада, сначала договоритесь, кто проверяет наличие товара."]
    ],
    scope: "Что получит руководитель?",
    result: "Сравним повторяющиеся задачи и предложим одну для начала. В плане объясним выбор, укажем, что отложить, какие шаги сделать дальше и на какой бюджет рассчитывать. Разработка инструмента оплачивается отдельно.",
    priceLink: "Состав плана и цена",
    ask: "Узнать о плане",
    contact: "Какая задача у вас повторяется?",
    guidance: "Опишите задачу в двух словах. Не присылайте имена клиентов и их письма. Тему можно изменить в форме. Запрос не обязывает вас делать заказ.",
    privacy: "Конфиденциальность на эстонском",
    submit: "Открыть запрос в почте"
  }
};

// Keep the visible offer, its price range and the selected form option in sync.
export function processAudit(lang: Lang) {
  const page = copy[lang];
  const plan = page.formats.cards[2];
  const range = plan.price.match(/^([\d ]+)-([\d ]+) € \+ (KM|VAT|KM \(НДС\))$/);
  if (!range || !page.form.needs.includes(plan.title)) throw new Error(`Check the AI start plan for ${lang}`);
  const [minPrice, maxPrice] = range.slice(1, 3).map(n => Number(n.replaceAll(" ", "")));
  return {
    ...auditCopy[lang],
    plan,
    offer: {
      "@type": "Offer",
      name: plan.title,
      priceSpecification: {
        "@type": "PriceSpecification",
        minPrice, maxPrice, priceCurrency: "EUR", valueAddedTaxIncluded: false
      }
    },
    form: {
      ...page.form,
      needs: [plan.title, ...page.form.needs.filter(need => need !== plan.title)],
      submit: auditCopy[lang].submit
    }
  };
}
