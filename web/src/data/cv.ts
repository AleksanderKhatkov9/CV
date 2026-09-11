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
    role: 'PHP / Laravel Developer (Full-stack)',
    location: 'Минск, Беларусь',
    availability: 'Удалённо или гибрид · полная занятость · без релокации и командировок',
    salary: 'от $2000 net',
    summaryTitle: 'О себе',
    summary:
      'PHP/Laravel-разработчик с 6+ годами коммерческой веб-разработки. Закрываю задачу целиком: backend, REST API, интерфейсы на Vue.js, выкладка и сопровождение на Linux/Docker. Опыт корпоративных порталов, ЭДО и Bitrix24. Ищу продукт или команду, где нужен сильный Laravel-разработчик с уверенным Vue и ответственностью за прод.',
    skillsTitle: 'Навыки',
    skills: [
      {
        label: 'Core',
        items: [
          'PHP',
          'Laravel',
          'JavaScript',
          'Vue.js',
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
        items: ['HTML/CSS/SCSS', 'Bitrix / Bitrix24', 'Apache', 'Vagrant'],
      },
      {
        label: 'Familiar',
        items: ['React', 'Next.js', 'Java', 'Oracle'],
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
        industry: 'Маркетинг / digital-агентства',
        bullets: [
          'Разработка и сопровождение Laravel-приложений: фичи, модули, дефекты в проде',
          'Full-stack задачи: серверная логика, REST API, UI на Vue.js, HTML/CSS/SCSS',
          'Рефакторинг, бизнес-логика, интеграции со смежными системами',
          'Окружения и деплой: Linux, Docker, Vagrant, Nginx/Apache',
        ],
        stack: 'PHP, Laravel, JS, Vue.js, MySQL/PostgreSQL, Docker, Linux, Git',
      },
      {
        title: 'PHP Web Developer',
        company: 'MITgroup',
        url: 'https://mitgroup.ru',
        period: 'авг 2022 — фев 2023',
        bullets: [
          'Доработки 1С-Bitrix и Bitrix24: модули, бизнес-логика, задачи портала',
          'Сопровождение внедрений и администрирование Bitrix',
        ],
      },
      {
        title: 'PHP Web Developer',
        company: 'АТЛАНТ',
        url: 'https://www.atlant.by',
        period: 'май 2021 — май 2022',
        bullets: [
          'Самописный корпоративный портал на native PHP',
          'Внедрение и доработки электронного документооборота, отчётность',
        ],
      },
      {
        title: 'PHP Web Developer',
        company: 'ООО «Эра защиты»',
        period: 'янв 2020 — май 2021',
        bullets: [
          'PHP (и Java по задачам): приложения с ЭЦП, отчётность, документооборот',
          'Участие в контуре, связанном с БелГИСС',
        ],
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
      '2021 — магистр, БГУ — ПО информационных систем',
      '2016 — магистр, БГУИР — компьютерные технологии проектирования ЭС',
      '2015 — высшее, БГУИР — техническое обеспечение безопасности',
    ],
    coursesTitle: 'Курсы',
    courses: 'EPAM RS School (Frontend, 2024) · EPAM Introduction to Java (2018) · English courses (2019–2026)',
  },
  en: {
    metaTitle: 'Aleksander Khatkov — PHP / Laravel Developer',
    print: 'Print / PDF',
    contactsTitle: 'Contact',
    role: 'PHP / Laravel Developer (Full-stack)',
    location: 'Minsk, Belarus',
    availability: 'Remote or hybrid · full-time · no relocation or business travel',
    summaryTitle: 'Summary',
    summary:
      'PHP/Laravel developer with 6+ years of commercial web experience. End-to-end delivery: backend services, REST APIs, Vue.js UI, and production deployment on Linux/Docker. Background in corporate portals, document workflows, and Bitrix24 customizations. Looking for a product or engineering team that needs a reliable Laravel engineer comfortable with frontend and production ownership.',
    skillsTitle: 'Skills',
    skills: [
      {
        label: 'Core',
        items: [
          'PHP',
          'Laravel',
          'JavaScript',
          'Vue.js',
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
        items: ['HTML/CSS/SCSS', 'Bitrix / Bitrix24', 'Apache', 'Vagrant'],
      },
      {
        label: 'Familiar',
        items: ['React', 'Next.js', 'Java', 'Oracle'],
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
        industry: 'Marketing / digital agencies',
        bullets: [
          'Build and maintain Laravel applications: features, module updates, production bugfixes',
          'Deliver full-stack work: server logic, REST APIs, Vue.js interfaces, HTML/CSS/SCSS',
          'Improve existing systems via refactoring, business logic changes, and third-party integrations',
          'Own environments and releases (Linux, Docker, Vagrant, Nginx/Apache)',
        ],
        stack: 'PHP, Laravel, JS, Vue.js, MySQL/PostgreSQL, Docker, Linux, Git',
      },
      {
        title: 'PHP Web Developer',
        company: 'MITgroup',
        url: 'https://mitgroup.ru',
        period: 'Aug 2022 – Feb 2023',
        bullets: [
          'Developed and extended 1C-Bitrix / Bitrix24 modules and portal workflows',
          'Supported live customer implementations and Bitrix administration',
        ],
      },
      {
        title: 'PHP Web Developer',
        company: 'ATLANT',
        url: 'https://www.atlant.by',
        period: 'May 2021 – May 2022',
        bullets: [
          'Maintained a custom native-PHP corporate portal for a large appliance manufacturer',
          'Implemented electronic document workflow features and related reporting',
        ],
      },
      {
        title: 'PHP Web Developer',
        company: 'Era Zashchity',
        period: 'Jan 2020 – May 2021',
        bullets: [
          'Built PHP applications involving digital signatures and reporting/document flows',
          'Contributed to certification-related project work (BelGISS-related scope)',
        ],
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
        url: 'https://gym.nexora.by/',
        description: 'Fitness service',
      },
    ],
    educationTitle: 'Education',
    education: [
      '2021 — Master’s studies, BSU — Software of Information Systems',
      '2016 — Master’s, BSUIR — Electronic Systems Design Technologies',
      '2015 — Bachelor’s, BSUIR — Technical Security Support',
    ],
    coursesTitle: 'Courses',
    courses: 'EPAM RS School Frontend (2024) · EPAM Introduction to Java (2018) · English language courses (ongoing)',
  },
}
