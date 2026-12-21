export interface DocParam {
  name: string;
  type: string;
  required?: boolean;
  description: string;
}

export interface DocCode {
  title: string;
  code: string;
}

export interface DocEndpoint {
  id: string;
  method: 'GET' | 'POST';
  path: string;
  title: string;
  description: string;
  params?: DocParam[];
  notes?: string[];
  examples: DocCode[];
}

export interface DocGroup {
  title: string;
  endpoints: DocEndpoint[];
}

const json = (value: unknown): string => JSON.stringify(value, null, 2);

const PRODUCT_FILTERS: DocParam[] = [
  { name: 'search', type: 'string', description: 'ეძებს დასახელებაში, აღწერაში, SKU-სა და ბრენდში' },
  { name: 'ids', type: 'list', description: 'პროდუქტის id ან SKU' },
  { name: 'category', type: 'list', description: 'კატეგორიის id ან slug. ქვეკატეგორიებიც შედის' },
  { name: 'brand', type: 'list', description: 'ბრენდის id ან დასახელება' },
  { name: 'color', type: 'list', description: 'ფერი, როგორც variants-ში წერია' },
  { name: 'price_from', type: 'number', description: 'მინიმალური საცალო ფასი' },
  { name: 'price_to', type: 'number', description: 'მაქსიმალური საცალო ფასი' },
  { name: 'in_stock', type: 'boolean', description: 'true: მარაგშია, false: ამოწურულია' },
  { name: 'on_sale', type: 'boolean', description: 'true: საცალო ფასი დაკლებულია, false: ფასდაკლების გარეშე' },
  { name: 'sort_by', type: 'string', description: 'newest, price_asc, price_desc ან name' },
];

const DELIVERY_PARAMS: DocParam[] = [
  { name: 'delivery_type', type: 'string', required: true, description: 'ყოველთვის delivery' },
  {
    name: 'delivery_time',
    type: 'string',
    required: true,
    description: 'next_day ან same_day. same_day მუშაობს მხოლოდ თბილისში',
  },
];

const ITEM_PARAMS: DocParam[] = [
  { name: 'items', type: 'array', required: true, description: 'პროდუქტები, მაქსიმუმ 50 პოზიცია' },
  { name: 'items[].product_id', type: 'string', required: true, description: 'პროდუქტის id ან SKU' },
  { name: 'items[].quantity', type: 'integer', required: true, description: 'რაოდენობა, მინიმუმ 1' },
  { name: 'items[].color', type: 'string', description: 'აუცილებელია, თუ პროდუქტს რამდენიმე ფერი აქვს' },
  {
    name: 'items[].sale_price',
    type: 'number',
    description: 'ფასი, რომელსაც კლიენტი იხდის. partner_price-ზე ნაკლები ვერ იქნება. თუ არ მიუთითებთ, აიღება საცალო ფასი',
  },
];

const PRODUCT = {
  id: 'a1d3d079-530b-416d-8ea6-62c1794eef71',
  sku: 'SKU-123',
  name: 'დამტენი 65W',
  description: 'სწრაფი დამტენი ორი USB-C პორტით',
  brand: 'Anker',
  warranty: '12 თვე',
  categories: ['დამტენები'],
  specifications: { ზოგადი: [{ name: 'სიმძლავრე', value: '65W' }] },
  currency: 'GEL',
  retail_price: '80.00',
  partner_price: '64.00',
  stock: 5,
  in_stock: true,
  images: ['https://assets.tene.ge/products-main/.../photo.webp'],
  variants: [
    {
      color: 'black',
      stock: 5,
      images: ['https://assets.tene.ge/products-main/.../photo.webp'],
    },
  ],
  updated_at: '2026-12-20T10:00:00Z',
};

const DELIVERY = {
  delivery_type: 'delivery',
  delivery_time: 'next_day',
  city: 'tbilisi',
  region: 'vake-saburtalo',
};

const ITEMS = [{ product_id: 'SKU-123', color: 'black', quantity: 1, sale_price: 80 }];

const ORDER_REQUEST = {
  external_order_id: 'WOO-1001',
  customer_type: 'individual',
  name: 'ნინო',
  surname: 'ბერიძე',
  phone_number: '599123456',
  email: 'client@example.com',
  ...DELIVERY,
  address: 'რუსთაველის გამზ. 1',
  details: 'ბინა 5',
  items: ITEMS,
};

const COMPANY_CUSTOMER = {
  customer_type: 'company',
  organization_type: 'llc',
  organization_name: 'კომპანია',
  organization_code: '123456789',
};

const ORDER = {
  order_id: 'K7M2P9QX',
  external_order_id: 'WOO-1001',
  status: 'approved',
  total: '90.00',
  delivery_price: '6.00',
  commission: '16.00',
  items: [
    {
      product_id: PRODUCT.id,
      sku: 'SKU-123',
      name: PRODUCT.name,
      color: 'black',
      quantity: 1,
      sale_price: '80.00',
      partner_price: '64.00',
    },
  ],
  created_at: '2026-12-21T09:30:00Z',
  updated_at: '2026-12-21T09:30:00Z',
};

const QUOTE = {
  lines: [
    {
      product_id: PRODUCT.id,
      product_name: PRODUCT.name,
      color: 'black',
      quantity: 1,
      image: {
        product_id: PRODUCT.id,
        image_uuid: '2c631bed-1927-4b82-b5f6-207a45b88f45',
        color: 'black',
        is_primary: true,
        extension: 'webp',
        quantity: 5,
      },
      retail_price: '80.00',
      partner_price: '64.00',
      sale_price: '80',
      commission: '16.00',
    },
  ],
  subtotal: '80',
  partner_subtotal: '64.00',
  delivery_price: '6',
  cash_on_delivery_fee: '4.00',
  total: '90.00',
  commission: '16.00',
};

const FEED_XML = `<?xml version="1.0" encoding="UTF-8"?>
<catalog generated_at="2026-12-21T09:30:00+00:00" currency="GEL" count="1">
  <product>
    <id>${PRODUCT.id}</id>
    <sku>SKU-123</sku>
    <name>${PRODUCT.name}</name>
    <description>${PRODUCT.description}</description>
    <brand>Anker</brand>
    <warranty>12 თვე</warranty>
    <retail_price>80.00</retail_price>
    <partner_price>64.00</partner_price>
    <stock>5</stock>
    <in_stock>true</in_stock>
    <updated_at>2026-12-20T10:00:00+00:00</updated_at>
    <categories>
      <category>დამტენები</category>
    </categories>
    <images>
      <image>https://assets.tene.ge/products-main/.../photo.webp</image>
    </images>
    <variants>
      <variant color="black" stock="5">
        <image>https://assets.tene.ge/products-main/.../photo.webp</image>
      </variant>
    </variants>
    <specifications>
      <group name="ზოგადი">
        <spec name="სიმძლავრე">65W</spec>
      </group>
    </specifications>
  </product>
</catalog>`;

export const DOC_INTRO =
  'მიიღეთ Tene-ს პროდუქტები თქვენს საიტზე და გამოგვიგზავნეთ შეკვეთები. პასუხები JSON ფორმატშია, ფასები კი ლარში.';

export const DOC_KEY_WARNING =
  'გასაღები შეინახეთ სერვერზე. ბრაუზერის კოდში მას ნებისმიერი ვიზიტორი დაინახავს.';

export const DOC_ERRORS_INTRO =
  'არასწორი ფორმატის მოთხოვნაზე პასუხი შეიძლება ჩვეულებრივი ტექსტი იყოს, ამიტომ ჯერ HTTP კოდი შეამოწმეთ.';

export const DOC_ERRORS:ReadonlyArray<{ status: number; description: string }> = [
  { status: 400, description: 'არასწორი პარამეტრი, არასაკმარისი მარაგი ან sale_price ნაკლებია partner_price-ზე' },
  { status: 401, description: 'API გასაღები არ არის მითითებული, არასწორია ან გაუქმებულია' },
  { status: 403, description: 'პარტნიორის ანგარიში შეჩერებულია' },
  { status: 404, description: 'პროდუქტი ან შეკვეთა ვერ მოიძებნა' },
  { status: 422, description: 'JSON-ში აკლია აუცილებელი ველი ან ველის ტიპი არასწორია' },
  { status: 500, description: 'შეცდომა ჩვენს მხარეს. სცადეთ მოგვიანებით' },
];

export const DOC_ERROR_EXAMPLE = json({ message: 'პროდუქტი ვერ მოიძებნა', code: null });

export function buildDocGroups(baseUrl: string): DocGroup[] {
  const get = (path: string): DocCode => ({
    title: 'მოთხოვნა',
    code: `curl '${baseUrl}${path}' \\\n  -H 'X-API-Key: tp_...'`,
  });
  const post = (path: string, body: unknown): DocCode => ({
    title: 'მოთხოვნა',
    code: [
      `curl -X POST '${baseUrl}${path}' \\`,
      `  -H 'X-API-Key: tp_...' \\`,
      `  -H 'Content-Type: application/json' \\`,
      `  -d '${json(body)}'`,
    ].join('\n'),
  });
  const response = (status: number, body: unknown): DocCode => ({ title: `პასუხი ${status}`, code: json(body) });

  return [
    {
      title: 'პროდუქტები',
      endpoints: [
        {
          id: 'products',
          method: 'GET',
          path: '/products',
          title: 'პროდუქტების სია',
          description: 'პროდუქტები გვერდებად, ფილტრებითა და ძებნით. ფილტრები ერთად მუშაობს.',
          params: [
            ...PRODUCT_FILTERS,
            { name: 'limit', type: 'integer', description: 'რამდენი პროდუქტი დაბრუნდეს: 1-დან 500-მდე, საწყისი 100' },
            { name: 'offset', type: 'integer', description: 'რამდენი პროდუქტი გამოტოვდეს, საწყისი 0' },
          ],
          notes: [
            'list ტიპის პარამეტრში მნიშვნელობები მძიმით გამოყავით: ids=SKU-123,SKU-456.',
            'retail_price საცალო ფასია, partner_price კი თქვენი ფასი.',
            'total არის ყველა შესაბამისი პროდუქტის რაოდენობა. შემდეგი გვერდისთვის offset გაზარდეთ limit-ით.',
          ],
          examples: [
            get('/products?search=65W&in_stock=true&sort_by=price_asc&limit=20'),
            response(200, { products: [PRODUCT], total: 1, limit: 20, offset: 0 }),
          ],
        },
        {
          id: 'product',
          method: 'GET',
          path: '/products/{id}',
          title: 'ერთი პროდუქტი',
          description: 'აბრუნებს ერთ პროდუქტს id-ით ან SKU-ით, იმავე ველებით, რაც სიაშია.',
          params: [{ name: 'id', type: 'string', required: true, description: 'პროდუქტის id ან SKU' }],
          examples: [get('/products/SKU-123')],
        },
        {
          id: 'categories',
          method: 'GET',
          path: '/categories',
          title: 'კატეგორიები',
          description: 'id ან slug გამოიყენეთ category ფილტრში. parent_id მშობელი კატეგორიაა.',
          examples: [
            get('/categories'),
            response(200, [
              { id: 1, parent_id: null, name: 'კვება', slug: 'power' },
              { id: 2, parent_id: 1, name: 'დამტენები', slug: 'chargers' },
            ]),
          ],
        },
        {
          id: 'brands',
          method: 'GET',
          path: '/brands',
          title: 'ბრენდები',
          description: 'id ან დასახელება გამოიყენეთ brand ფილტრში.',
          examples: [get('/brands'), response(200, [{ id: 1, name: 'Anker' }])],
        },
        {
          id: 'feed',
          method: 'GET',
          path: '/feed.json, /feed.xml',
          title: 'სრული კატალოგი',
          description:
            'აბრუნებს ყველა პროდუქტს ერთად. მუშაობს იგივე ფილტრები, რაც პროდუქტების სიაში, მაგრამ limit და offset არ მოქმედებს.',
          notes: [
            'თუ თქვენი პლატფორმა ჰედერს ვერ აგზავნის, გასაღები ბმულში მიუთითეთ: ?api_key=tp_...',
            'feed.json იმავე სტრუქტურას აბრუნებს, რასაც /products.',
          ],
          examples: [get('/feed.xml?in_stock=true'), { title: 'პასუხი 200', code: FEED_XML }],
        },
      ],
    },
    {
      title: 'შეკვეთები',
      endpoints: [
        {
          id: 'quote',
          method: 'POST',
          path: '/quote',
          title: 'ფასის გამოთვლა',
          description: 'ითვლის მიწოდებას, ჯამსა და თქვენს საკომისიოს. შეკვეთა არ იქმნება.',
          params: [
            ...DELIVERY_PARAMS,
            { name: 'city', type: 'string', description: 'ქალაქი, იხილეთ სია ქვემოთ' },
            { name: 'region', type: 'string', description: 'თბილისის რაიონი. same_day მიწოდების ფასი მასზეა დამოკიდებული' },
            ...ITEM_PARAMS,
          ],
          notes: ['საკომისიო = (sale_price - partner_price) × quantity.'],
          examples: [post('/quote', { ...DELIVERY, items: ITEMS }), response(200, QUOTE)],
        },
        {
          id: 'create-order',
          method: 'POST',
          path: '/orders',
          title: 'შეკვეთის გაგზავნა',
          description: 'ქმნის შეკვეთას. კლიენტი იხდის კურიერთან, მიწოდება ხდება კლიენტის მისამართზე.',
          params: [
            {
              name: 'external_order_id',
              type: 'string',
              description: 'შეკვეთის ნომერი თქვენს სისტემაში, მაქსიმუმ 255 სიმბოლო',
            },
            { name: 'customer_type', type: 'string', required: true, description: 'individual ან company' },
            { name: 'name, surname', type: 'string', required: true, description: 'სახელი და გვარი, individual-ისთვის' },
            {
              name: 'organization_type, organization_name, organization_code',
              type: 'string',
              required: true,
              description: 'სამართლებრივი ფორმა, დასახელება და საიდენტიფიკაციო კოდი, company-სთვის',
            },
            { name: 'phone_number', type: 'string', required: true, description: 'კლიენტის მობილური, მაგალითად 599123456' },
            { name: 'secondary_phone_number', type: 'string', description: 'დამატებითი მობილური' },
            { name: 'email', type: 'string', description: 'თუ არ მიუთითებთ, გამოიყენება თქვენი ანგარიშის ელფოსტა' },
            ...DELIVERY_PARAMS,
            { name: 'city', type: 'string', required: true, description: 'ქალაქი, იხილეთ სია ქვემოთ' },
            { name: 'region', type: 'string', description: 'აუცილებელია, თუ city არის tbilisi' },
            { name: 'address', type: 'string', required: true, description: 'ქუჩა და ნომერი' },
            { name: 'details', type: 'string', description: 'ბინა, სართული, სადარბაზო' },
            { name: 'comment', type: 'string', description: 'კომენტარი შეკვეთაზე' },
            ...ITEM_PARAMS,
          ],
          notes: [
            'ახალი შეკვეთა აბრუნებს 201-ს. იმავე external_order_id-ით განმეორებითი მოთხოვნა ახალ შეკვეთას არ ქმნის და აბრუნებს არსებულს, კოდით 200.',
            'პასუხში ყოველთვის შეამოწმეთ status. მიღებული შეკვეთის სტატუსია approved.',
          ],
          examples: [
            post('/orders', ORDER_REQUEST),
            { title: 'კომპანიისთვის name და surname შეცვალეთ', code: json(COMPANY_CUSTOMER) },
            response(201, ORDER),
          ],
        },
        {
          id: 'orders',
          method: 'GET',
          path: '/orders',
          title: 'შეკვეთების სია',
          description: 'თქვენი შეკვეთები, ახლიდან ძველისკენ.',
          params: [
            { name: 'search', type: 'string', description: 'შეკვეთის ნომერი, კლიენტის სახელი, გვარი ან ტელეფონი' },
            { name: 'status', type: 'list', description: 'ერთი ან რამდენიმე სტატუსი, მძიმით გამოყოფილი' },
            { name: 'limit', type: 'integer', description: '1-დან 100-მდე, საწყისი 20' },
            { name: 'offset', type: 'integer', description: 'რამდენი შეკვეთა გამოტოვდეს, საწყისი 0' },
          ],
          examples: [
            get('/orders?status=approved,delivered&limit=20'),
            response(200, { orders: [ORDER], total: 1, limit: 20, offset: 0 }),
          ],
        },
        {
          id: 'order',
          method: 'GET',
          path: '/orders/{order_id}',
          title: 'ერთი შეკვეთა',
          description: 'აბრუნებს შეკვეთას და მის მიმდინარე სტატუსს, იმავე ველებით, რაც სიაშია.',
          params: [
            { name: 'order_id', type: 'string', required: true, description: 'ჩვენი order_id ან თქვენი external_order_id' },
          ],
          examples: [get('/orders/WOO-1001')],
        },
      ],
    },
  ];
}
