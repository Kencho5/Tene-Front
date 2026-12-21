import { CategoryTreeNode } from '@core/interfaces/categories.interface';

export interface CategoryFaq {
  question: string;
  answer: string;
}

export interface CategoryContent {
  heading: string;
  title?: string;
  description?: string;
  intro: string;
  faqs: CategoryFaq[];
}

const DELIVERY_FAQ: CategoryFaq = {
  question: 'როდის მივიღებ შეკვეთას?',
  answer:
    'თბილისში მეორე სამუშაო დღეს მოგიტანთ, 6 ლარად. თუ გეჩქარებათ, 1 საათშიც მოგიტანთ, უბნის მიხედვით 15 ან 25 ლარად. სხვა ქალაქებში 2-3 სამუშაო დღე სჭირდება.',
};

const CONTENT_BY_CATEGORY_ID: Record<number, Omit<CategoryContent, 'heading'> & { heading?: string }> = {
  66: {
    heading: 'USB კაბელები',
    title: 'USB კაბელები: Type-C, Lightning, Micro USB | Tene',
    description:
      'ტენეს Type-C, Lightning და Micro USB კაბელები, 20 სმ-დან 5 მეტრამდე. ნახეთ ფასები და შეუკვეთეთ, ან მოგვაკითხეთ თბილისში, სოხუმის ქუჩა 4/6ა.',
    intro:
      'Type-C, Lightning და Micro USB კაბელები ტელეფონისა და ლეპტოპისთვის. სიგრძე 20 სანტიმეტრიდან 5 მეტრამდე შეგიძლიათ აირჩიოთ.',
    faqs: [
      {
        question: 'რომელი კაბელი უნდა ჩემს ტელეფონს?',
        answer:
          'iPhone 15-ს და უფრო ახალს Type-C უნდა, iPhone 14-ს და უფრო ძველს Lightning. ახალ Android ტელეფონებს ძირითადად Type-C აქვს, ძველებს Micro USB.',
      },
      {
        question: 'რამდენვატიანი კაბელი ვიყიდო?',
        answer:
          'ნახეთ, რამდენი ვატი აწერია თქვენს დამტენს, და კაბელიც იმავე ან მეტი სიმძლავრის აიღეთ. ლეპტოპისთვის 67 ან 120 ვატიანი Type-C to Type-C დაგჭირდებათ.',
      },
      {
        question: 'რამდენ ხანს აქვს გარანტია?',
        answer:
          '70 სანტიმეტრამდე კაბელს 1 თვე აქვს, 1 მეტრიანს 3 თვე, 1.3 მეტრიანს და უფრო გრძელს 12 თვე.',
      },
      {
        question: 'სად ვიყიდო USB კაბელი თბილისში?',
        answer:
          'ჩვენი მაღაზია სოხუმის ქუჩა 4/6ა-შია. ორშაბათიდან შაბათის ჩათვლით ვმუშაობთ, 9:00-დან 18:00-მდე. ტენეს კაბელებს სხვა მაღაზიებშიც იპოვით, მისამართები გვერდზე „სად იყიდება ტენე“ წერია.',
      },
      DELIVERY_FAQ,
    ],
  },
  3: {
    intro: 'ტელეფონის დამტენები USB-C და USB-A პორტებით: iPhone, Samsung, Xiaomi და სხვა.',
    faqs: [
      {
        question: 'რამდენვატიანი დამტენი უნდა ჩემს ტელეფონს?',
        answer:
          'ნახეთ, მაქსიმუმ რამდენ ვატს იღებს ტელეფონი, და დამტენიც იმდენივე ან მეტი აიღეთ. უფრო მძლავრი დამტენი არ აფუჭებს, ტელეფონი თვითონ იღებს იმდენს, რამდენიც სჭირდება.',
      },
      {
        question: 'ტელეფონის დამტენით ლეპტოპსაც დავტენი?',
        answer:
          'თუ ლეპტოპი USB-C-ით იტენება და დამტენს საკმარისი ვატი აქვს, კი. რამდენი ვატი სჭირდება, ლეპტოპის საკუთარ დამტენს აწერია.',
      },
      DELIVERY_FAQ,
    ],
  },
  5: {
    intro: 'სადენიანი და უსადენო ყურსასმენები ტელეფონისა და კომპიუტერისთვის.',
    faqs: [
      {
        question: 'რომელი სადენიანი ყურსასმენი უნდა ჩემს ტელეფონს?',
        answer:
          'iPhone 15-ს და უფრო ახალს Type-C უნდა, iPhone 7-დან 14-მდე Lightning. Android-ზე ნახეთ, Type-C პორტი აქვს თუ ჩვეულებრივი 3.5 მმ.',
      },
      {
        question: 'უსადენო ყურსასმენი iPhone-ზეც მუშაობს და Android-ზეც?',
        answer: 'კი, Bluetooth ყურსასმენი ორივეს უერთდება.',
      },
      DELIVERY_FAQ,
    ],
  },
  41: {
    heading: 'ტელეფონის სამაგრები მანქანისთვის',
    intro: 'ტელეფონის სამაგრები, რომ გზაში ტელეფონი ხელში არ გეჭიროთ.',
    faqs: [
      {
        question: 'რომელი სამაგრი ავირჩიო?',
        answer:
          'ჯერ გადაწყვიტეთ, სად გინდათ დამაგრება: პანელზე, საქარე მინაზე თუ ვენტილაციაზე. მერე ნახეთ, თქვენი ტელეფონის ზომაზე თუ არის.',
      },
      {
        question: 'მაგნიტური სამაგრი ყველა ტელეფონს უდგება?',
        answer:
          'MagSafe-იან iPhone-ს პირდაპირ ემაგრება. სხვა ტელეფონს მაგნიტური ქეისი ან ლითონის ფირფიტა დასჭირდება.',
      },
      DELIVERY_FAQ,
    ],
  },
  17: {
    heading: 'მობილური ტელეფონები',
    title: 'მობილური ტელეფონები: ფასები და ონლაინ ყიდვა | Tene',
    intro: 'აირჩიეთ ტელეფონი ბრენდით, ფერით ან ფასით და შეუკვეთეთ ონლაინ.',
    faqs: [
      {
        question: 'რას მივაქციო ყურადღება ტელეფონის ყიდვისას?',
        answer:
          'ნახეთ მეხსიერება, ბატარეა, კამერა და გარანტია. ყველაფერი პროდუქტის გვერდზე, ტექნიკურ მონაცემებში წერია.',
      },
      DELIVERY_FAQ,
    ],
  },
};

function toPlainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCategoryContent(category: CategoryTreeNode): CategoryContent {
  const content = CONTENT_BY_CATEGORY_ID[category.id];
  return {
    ...content,
    heading: content?.heading ?? category.name,
    intro: content?.intro ?? toPlainText(category.description ?? ''),
    faqs: content?.faqs ?? [],
  };
}
