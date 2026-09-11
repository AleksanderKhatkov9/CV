import { useEffect, useState } from 'react'
import portrait from './assets/Hatkov.jpg'
import { copy, profile, type Locale } from './data/cv'
import './App.css'

function App() {
  const [locale, setLocale] = useState<Locale>('ru')
  const cv = copy[locale]
  const name = locale === 'ru' ? profile.nameRu : profile.nameEn

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = cv.metaTitle
  }, [locale, cv.metaTitle])

  return (
    <div className="shell">
      <div className="toolbar">
        <div className="lang" role="group" aria-label="Language">
          <button
            type="button"
            className={locale === 'ru' ? 'is-active' : ''}
            onClick={() => setLocale('ru')}
          >
            RU
          </button>
          <button
            type="button"
            className={locale === 'en' ? 'is-active' : ''}
            onClick={() => setLocale('en')}
          >
            EN
          </button>
        </div>
        <button type="button" className="print" onClick={() => window.print()}>
          {cv.print}
        </button>
      </div>

      <article className="page">
        <aside className="rail">
          <div className="mark">
            <img src={portrait} alt={name} />
          </div>
          <p className="eyebrow">{cv.role}</p>
          <h1>{name}</h1>
          <p className="place">
            {cv.location}
            <span>{cv.availability}</span>
          </p>
          {cv.salary ? <p className="salary">{cv.salary}</p> : null}

          <section>
            <h2>{cv.contactsTitle}</h2>
            <ul className="contacts">
              <li>
                <a href={profile.phoneHref}>{profile.phone}</a>
              </li>
              <li>
                <a href={`mailto:${profile.email}`}>{profile.email}</a>
              </li>
              <li>
                <a href={profile.telegramHref} target="_blank" rel="noreferrer">
                  Telegram {profile.telegram}
                </a>
              </li>
              <li>
                <a href={profile.githubHref} target="_blank" rel="noreferrer">
                  {profile.github}
                </a>
              </li>
              {profile.portfolio.map((item) => (
                <li key={item.href}>
                  <a href={item.href} target="_blank" rel="noreferrer">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>{cv.skillsTitle}</h2>
            {cv.skills.map((group) => (
              <div className="skill-group" key={group.label}>
                <h3>{group.label}</h3>
                <ul className="chips">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section>
            <h2>{cv.languagesTitle}</h2>
            <p className="muted">{cv.languages}</p>
          </section>

          <section>
            <h2>{cv.educationTitle}</h2>
            <ul className="edu">
              {cv.education.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </aside>

        <div className="main">
          <section>
            <h2>{cv.summaryTitle}</h2>
            <p className="lead">{cv.summary}</p>
          </section>

          <section>
            <h2>{cv.experienceTitle}</h2>
            <ol className="timeline">
              {cv.roles.map((role) => (
                <li key={`${role.company}-${role.period}`} className={role.condensed ? 'is-condensed' : ''}>
                  <div className="role-head">
                    <div>
                      <h3>
                        {role.title}
                        <span>
                          {role.url ? (
                            <a href={role.url} target="_blank" rel="noreferrer">
                              {role.company}
                            </a>
                          ) : (
                            role.company
                          )}
                        </span>
                      </h3>
                      {role.industry ? <p className="industry">{role.industry}</p> : null}
                    </div>
                    <time>{role.period}</time>
                  </div>
                  <ul>
                    {role.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                  {role.stack ? <p className="stack">{role.stack}</p> : null}
                </li>
              ))}
            </ol>
          </section>

          <div className="split">
            <section>
              <h2>{cv.projectsTitle}</h2>
              <ul className="projects">
                {cv.projects.map((project) => (
                  <li key={project.url}>
                    <a href={project.url} target="_blank" rel="noreferrer">
                      {project.name}
                    </a>
                    <span>{project.description}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>{cv.coursesTitle}</h2>
              <p className="muted">{cv.courses}</p>
            </section>
          </div>
        </div>
      </article>
    </div>
  )
}

export default App
