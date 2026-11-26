export type Locale = 'ru' | 'en'

export type SkillGroup = {
  label: string
  items: string[]
}

export type Role = {
  title: string
  company: string
  url?: string
  period: string
  industry?: string
  condensed?: boolean
  bullets: string[]
  stack?: string
}

export type Project = {
  name: string
  url: string
  description: string
}

export type CvCopy = {
  metaTitle: string
  print: string
  contactsTitle: string
  role: string
  location: string
  availability: string
  salary?: string
  summaryTitle: string
  summary: string
  skillsTitle: string
  skills: SkillGroup[]
  languagesTitle: string
  languages: string
  experienceTitle: string
  roles: Role[]
  projectsTitle: string
  projects: Project[]
  educationTitle: string
  education: string[]
  coursesTitle: string
  courses: string
}

export const profile = {
  nameRu: 'Хатьков Александр',
  nameEn: 'Aleksander Khatkov',
  initials: 'AK',
  phone: '+375 33 638-91-05',
  phoneHref: 'tel:+375336389105',
  email: 'bendar01991@gmail.com',
  telegram: '@SashsaHatkov',
  telegramHref: 'https://t.me/SashsaHatkov',
  github: 'github.com/AleksanderKhatkov9',
  githubHref: 'https://github.com/AleksanderKhatkov9',
  portfolio: [
    { label: 'nexora.by', href: 'https://nexora.by/' },
    { label: 'gym.nexora.by', href: 'https://gym.nexora.by/' },
  ],
}

export const copy: Record<Locale, CvCopy> = {
  ru: {
    metaTitle: 'Хатьков Александр — PHP / Laravel Developer',
    print: 'Печать / PDF',
    contactsTitle: 'Контакты',
    role: 'PHP / Laravel-разработчик',
    location: 'Минск, Беларусь',
    availability: 'Офис, удалённо или гибрид · полная занятость · без переезда, командировки возможны',
    salary: 'от $2000 net',
    summaryTitle: 'О себе',
    summary:
      'PHP/Laravel-разработчик с 7 годами коммерческой веб-разработки, с января 2020 года. В BZR веду сервисы агентства: Laravel, REST API, Vue.js и Next.js, выкладка на Linux. До этого — корпоративные порталы, электронный документооборот, 1C-Bitrix и Bitrix24.',
    skillsTitle: 'Навыки',
    skills: [
      {
        label: 'Core',
        items: [
          'PHP',
          'Laravel',
          'JavaScript',
          'Vue.js',
          'React',
          'Next.js',
          'REST API',
          'MySQL',
          'PostgreSQL',
          'Git',
          'Linux',
          'Docker',
          'Nginx',
        ],
      },
      {
        label: 'Working',
        items: [
          'HTML/CSS/SCSS',
          'Laravel Nova',
          'MoonShine',
          'CI/CD',
          'Deployer',
          'PM2',
          'Bitrix / Bitrix24',
          'Apache',
          'Vagrant',
        ],
      },
      {
        label: 'Familiar',
        items: ['Java', 'Oracle'],
      },
    ],
    languagesTitle: 'Языки',
    languages: 'Русский — родной · English — B1 (документация, переписка)',
    experienceTitle: 'Опыт',
    roles: [
      {
        title: 'PHP Web Developer',
        company: 'BZR',
        url: 'https://bzr.by',
        period: 'фев 2023 — н.в.',
        industry: 'Маркетинг, реклама, BTL, PR',
        bullets: [
          'LGM (lgm.by). Принял legacy на Laravel и Nova: разобрал модули и путь данных до Яндекс Карт и выпускал функционал в работающий прод',
          'LGM. Нашёл генерацию PDF, которая роняла сайт с 500, исправил её и ускорил',
          'LGM. Вынес кастомизацию Nova в отдельный пакет (REST API и Vue), запустил личный кабинет и переписал парсер по принципам OOP и SOLID',
          'LGM. Настроил выкладку на Linux через Deployer и CI/CD, сопровождаю 5 серверов',
          'MAO (mao.by). Спроектировал систему с нуля на модели LGM: конструкции и карта те же, данные вносит сам пользователь',
          'MAO. Сделал загрузку данных и изображений в карточку конструкции и отчёт из этих данных',
          'MAO. Перенёс парсер и Яндекс Карты из LGM и добавил второй источник — правки пользователя. Сервер и деплой поднял сам',
          'Marketis (marketis.by). Разделил сайт на Next.js и Laravel API с админкой MoonShine и вывел связку в прод',
          'Marketis. Настроил Nginx как reverse proxy и PM2 для процесса Next.js',
          'Marketis. Убрал блокировки API при массовом добавлении статей: переписал запросы на backend',
          'BZR HR. Свёл магазин и календарь к одному пересчёту очков: баланс на сайте совпадает с операцией и обновляется сразу после неё',
        ],
        stack:
          'PHP, Laravel, Nova, MoonShine, Vue.js, React, Next.js, MySQL/PostgreSQL, Docker, Linux, Nginx, CI/CD, Deployer, PM2',
      },
      {
        title: 'PHP Web Developer',
        company: 'MITgroup',
        url: 'https://mitgroup.ru',
        period: 'авг 2022 — фев 2023',
        bullets: [
          'Дорабатывал модули и бизнес-логику на 1C-Bitrix и Bitrix24, вёл задачи на портале',
          'Сопровождал действующие внедрения: правки под заказчика и администрирование Bitrix',
        ],
        stack: 'PHP, 1C-Bitrix, Bitrix24',
      },
      {
        title: 'PHP Web Developer',
        company: 'АТЛАНТ',
        url: 'https://www.atlant.by',
        period: 'май 2021 — май 2022',
        industry: 'Производство бытовой техники',
        bullets: [
          'Вёл самописный веб-портал компании на нативном PHP: новый функционал и сопровождение',
          'Внедрил электронный документооборот в информационную систему предприятия и делал отчёты по нему',
          'Сопровождал прикладное ПО на стороне веб-стека',
        ],
        stack: 'PHP, JavaScript, HTML, CSS, MySQL, PostgreSQL, Oracle',
      },
      {
        title: 'PHP Web Developer',
        company: 'ООО «Эра защиты»',
        period: 'янв 2020 — май 2021',
        industry: 'Защита информации, сертификация',
        bullets: [
          'Писал на PHP и Java, в том числе приложения с электронной цифровой подписью',
          'Участвовал в проекте, связанном с БелГИСС',
          'Готовил отчётность и вёл документооборот',
        ],
        stack: 'PHP, Java, JavaScript, MySQL, PostgreSQL, Apache, Nginx, Linux',
      },
      {
        title: 'Инженер-электроник',
        company: 'Национальный аэропорт Минск',
        url: 'https://airport.by',
        period: 'июн 2016 — май 2019',
        condensed: true,
        bullets: [
          'Обслуживание 300+ единиц техники, Windows / Windows Server — инфраструктурный фон, не commercial development',
        ],
      },
      {
        title: 'Инженер-электроник',
        company: 'Минский часовой завод',
        url: 'https://luch.by',
        period: 'июн 2014 — июн 2016',
        condensed: true,
        bullets: ['Парк 200+ ед., сети, ПЭВМ'],
      },
    ],
    projectsTitle: 'Проекты',
    projects: [
      {
        name: 'Nexora',
        url: 'https://nexora.by/',
        description: 'Сайт студии',
      },
      {
        name: 'GymCloud',
        url: 'https://gym.nexora.by/',
        description: 'Сервис для фитнеса',
      },
    ],
    educationTitle: 'Образование',
    education: [
      '2021 — переподготовка, БГУ — ПО информационных систем',
      '2016 — магистр, БГУИР — компьютерные технологии проектирования электронных систем',
      '2015 — высшее, БГУИР — техническое обеспечение безопасности',
      '2011 — колледж промышленности строительных материалов — техник-электромеханик',
    ],
    coursesTitle: 'Курсы',
    courses:
      'Английский: МГЛУ (2026), Union Jack School (2024), курсы Лазарева (2019) · EPAM RS School Frontend (2024) · EPAM Introduction to Java (2018)',
  },
  en: {
    metaTitle: 'Aleksander Khatkov — PHP / Laravel Developer',
    print: 'Print / PDF',
    contactsTitle: 'Contact',
    role: 'PHP / Laravel Developer',
    location: 'Minsk, Belarus',
    availability: 'On-site, remote, or hybrid · full-time · no relocation, business travel possible',
    summaryTitle: 'Summary',
    summary:
      'PHP/Laravel developer with 7 years of commercial web development since January 2020. At BZR I own the agency services: Laravel, REST APIs, Vue.js and Next.js, and Linux deployment. Before that — corporate portals, electronic document workflow, 1C-Bitrix, and Bitrix24.',
    skillsTitle: 'Skills',
    skills: [
      {
        label: 'Core',
        items: [
          'PHP',
          'Laravel',
          'JavaScript',
          'Vue.js',
          'React',
          'Next.js',
          'REST API',
          'MySQL',
          'PostgreSQL',
          'Git',
          'Linux',
          'Docker',
          'Nginx',
        ],
      },
      {
        label: 'Working',
        items: [
          'HTML/CSS/SCSS',
          'Laravel Nova',
          'MoonShine',
          'CI/CD',
          'Deployer',
          'PM2',
          'Bitrix / Bitrix24',
          'Apache',
          'Vagrant',
        ],
      },
      {
        label: 'Familiar',
        items: ['Java', 'Oracle'],
      },
    ],
    languagesTitle: 'Languages',
    languages: 'Russian — native · English — B1 (technical reading & written communication)',
    experienceTitle: 'Experience',
    roles: [
      {
        title: 'PHP Web Developer',
        company: 'BZR',
        url: 'https://bzr.by',
        period: 'Feb 2023 – Present',
        industry: 'Marketing, advertising, BTL, PR',
        bullets: [
          'LGM (lgm.by). Took over a Laravel and Nova legacy codebase: mapped the modules and the data path into Yandex Maps, and shipped features into a live production system',
          'LGM. Found PDF generation that crashed the site with HTTP 500, fixed it, and made it faster',
          'LGM. Extracted Nova customizations into a separate package (REST API and Vue), launched a personal account, and rewrote the parser along OOP and SOLID',
          'LGM. Set up Linux deploys with Deployer and CI/CD; I maintain 5 servers',
          'MAO (mao.by). Designed the system from scratch on the LGM model: the same structures and map, with the user entering the data',
          'MAO. Built data and image upload into a structure card, and a report generated from that data',
          'MAO. Moved the parser and Yandex Maps from LGM and added a second source — the user’s own edits. I set up the server and the deploy myself',
          'Marketis (marketis.by). Split the site into Next.js and a Laravel API with a MoonShine admin, and shipped the pair to production',
          'Marketis. Configured Nginx as a reverse proxy and PM2 for the Next.js process',
          'Marketis. Removed API lockups during bulk article imports by rewriting the backend queries',
          'BZR HR. Unified the shop and the calendar onto one points recalculation: the on-site balance matches the operation and updates right after it',
        ],
        stack:
          'PHP, Laravel, Nova, MoonShine, Vue.js, React, Next.js, MySQL/PostgreSQL, Docker, Linux, Nginx, CI/CD, Deployer, PM2',
      },
      {
        title: 'PHP Web Developer',
        company: 'MITgroup',
        url: 'https://mitgroup.ru',
        period: 'Aug 2022 – Feb 2023',
        bullets: [
          'Extended modules and business logic in 1C-Bitrix and Bitrix24, and tracked tasks on the portal',
          'Supported live implementations: client-specific changes and Bitrix administration',
        ],
        stack: 'PHP, 1C-Bitrix, Bitrix24',
      },
      {
        title: 'PHP Web Developer',
        company: 'ATLANT',
        url: 'https://www.atlant.by',
        period: 'May 2021 – May 2022',
        industry: 'Home appliance manufacturing',
        bullets: [
          'Owned the company’s custom PHP web portal: new features and ongoing support',
          'Introduced electronic document workflow into the enterprise system and built reports on top of it',
          'Maintained application software on the web stack',
        ],
        stack: 'PHP, JavaScript, HTML, CSS, MySQL, PostgreSQL, Oracle',
      },
      {
        title: 'PHP Web Developer',
        company: 'Era Zashchity',
        period: 'Jan 2020 – May 2021',
        industry: 'Information security, certification',
        bullets: [
          'Wrote PHP and Java, including applications with a digital signature',
          'Contributed to a project related to BelGISS',
          'Prepared reports and maintained document workflow',
        ],
        stack: 'PHP, Java, JavaScript, MySQL, PostgreSQL, Apache, Nginx, Linux',
      },
      {
        title: 'Electronics Engineer',
        company: 'Minsk National Airport',
        url: 'https://airport.by',
        period: 'Jun 2016 – May 2019',
        condensed: true,
        bullets: [
          'Maintained 300+ technical assets and Windows Server environments — infrastructure background, not commercial development',
        ],
      },
      {
        title: 'Electronics Engineer',
        company: 'Minsk Watch Plant',
        url: 'https://luch.by',
        period: 'Jun 2014 – Jun 2016',
        condensed: true,
        bullets: ['Supported 200+ devices and local networks'],
      },
    ],
    projectsTitle: 'Selected projects',
    projects: [
      {
        name: 'Nexora',
        url: 'https://nexora.by/',
        description: 'Studio website',
      },
      {
        name: 'GymCloud',
        url: 'https://gymcloudfit.xyz',
        description: 'Fitness service',
      },
    ],
    educationTitle: 'Education',
    education: [
      '2021 — professional retraining, BSU — Software of Information Systems',
      '2016 — Master’s, BSUIR — Computer Technologies for Electronic Systems Design',
      '2015 — Bachelor’s, BSUIR — Technical Security Support',
      '2011 — College of the Building Materials Industry — electromechanical technician',
    ],
    coursesTitle: 'Courses',
    courses:
      'English: MSLU (2026), Union Jack School (2024), Lazarev courses (2019) · EPAM RS School Frontend (2024) · EPAM Introduction to Java (2018)',
  },
}
