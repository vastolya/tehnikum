import Image from "next/image";

// Содержимое окна «О франшизе White Rabbit Family». Факты и цифры — из материалов WRF (см. docs/DECISIONS.md);
// при правке не дополнять их догадками.
const franchiseIntro = "«Техникум» — городское гастробистро White Rabbit Family с авторской кухней, открытой кухней и коктейлями на каждый день. Совместный проект Бориса Зарькова и Владимира Мухина.";

export default function FranchiseDetails({ titleId, onContact }: { titleId: string; onContact: () => void }) {
  return <>
    <h2 data-reveal id={titleId} className="self-start"><Image src="/brand/tehnikum-logo.svg" alt="Техникум" width={1843} height={227} className="h-auto w-64 max-w-full sm:w-96" /></h2>
    <div className="mt-8 max-w-4xl font-brand-mono text-base leading-[1.7] sm:mt-12 sm:text-xl md:text-2xl"><p data-reveal>{franchiseIntro}</p></div>
    <div className="mt-12 w-full space-y-16 font-brand-mono text-sm leading-relaxed sm:text-base">
      <Image src="/images/franchise-source/bistro.jpg" alt="Интерьер бистро с росписью на стене" width={1680} height={1120} className="aspect-[16/7] w-full rounded-lg object-cover" />
      <section>
        <h3 className="font-brand text-3xl font-light">Условия франшизы</h3>
        <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {[["Паушальный взнос", "25 млн ₽"], ["Роялти", "6%"], ["Инвестиции", "от 150 млн ₽"], ["Выручка в год", "от 220 млн ₽"], ["Окупаемость", "от 36 месяцев"], ["Срок открытия", "7–10 месяцев"]].map(([label, value]) => <div key={label} className="border-t border-white/30 pt-3"><dt className="text-white/70">{label}</dt><dd className="mt-2 text-xl">{value}</dd></div>)}
        </dl>
        <p className="mt-6 text-white/70">Сумма инвестиций может изменяться в зависимости от конфигурации и площади бистро. Уточняйте актуальные условия у команды франчайзинга.</p>
      </section>
      <section>
        <h3 className="font-brand text-3xl font-light">10 преимуществ франчайзинга WRF</h3>
        <ol className="mt-6 grid list-decimal gap-x-10 gap-y-4 pl-5 sm:grid-cols-2"><li>Сильный бренд</li><li>Эффективная бизнес-модель с высокой доходностью</li><li>Помощь в открытии бистро и обучении команды</li><li>Единые стандарты процессов и меню</li><li>Централизованные поставщики</li><li>Общая маркетинговая стратегия</li><li>Инновационные технологии</li><li>Поддержка 24/7</li><li>Интеграция в бизнес-стратегию компании</li><li>Возможность развивать другие бренды WRF</li></ol>
      </section>
      <section>
        <h3 className="font-brand text-3xl font-light">Ключевые характеристики</h3>
        <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">{[["Тип заведения", "Гастробистро"], ["Часы работы", "Завтрак, обед, ужин"], ["Ценовой сегмент", "Средний"], ["Обслуживание", "À la carte"], ["Кухня", "Современная гастрономия с азиатскими акцентами и комфортной едой на каждый день"], ["Атмосфера", "Комфортная и демократичная, для повседневных визитов и вечернего отдыха"], ["Поводы для визита", "Завтрак, бизнес-ланч, деловая или семейная встреча, встреча с друзьями, свидание, новый кулинарный опыт в одиночестве и ужин до или после культурных событий"]].map(([label, value]) => <div key={label} className="border-t border-white/30 pt-3"><dt className="text-white/70">{label}</dt><dd className="mt-2">{value}</dd></div>)}</dl>
      </section>
      <section>
        <h3 className="font-brand text-3xl font-light">Преимущества Техникума</h3>
        <ul className="mt-6 space-y-4"><li><strong>Стандарты White Rabbit Family.</strong> Единые требования к качеству, сервису и операционному управлению.</li><li><strong>Сервис уровня Michelin.</strong> Внимание к гостям и высокий уровень обслуживания.</li><li><strong>Локации с высоким пешеходным трафиком.</strong> Центральные и востребованные районы города.</li><li><strong>Средний чек и маржинальность.</strong> Ориентиры: 1 800 ₽ и 35–42% соответственно.</li><li><strong>Быстрая подача.</strong> Большинство позиций готовятся не более 20 минут.</li><li><strong>Гастрономия на каждый день.</strong> Понятное меню и частые повторные визиты.</li><li><strong>Авторские коктейли и бар.</strong> Собственные заготовки, сезонные обновления и высокая доля барной выручки.</li><li><strong>Городская атмосфера.</strong> Пространство для деловых встреч, обедов и вечернего отдыха.</li></ul>
      </section>
      <section className="border-t border-white/25 pt-10">
        <h3 className="font-brand text-3xl font-light">Ядро целевой аудитории</h3>
        <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-16">
          <div><p className="text-lg text-brand-red">Ключевая аудитория формата</p><div className="mt-8 border-l border-brand-red pl-6"><p className="font-brand text-4xl font-light">18–40 лет</p><p className="mt-6">Активные люди, которые стремятся к балансу работы и отдыха, следят за здоровьем, ценят качество и разумные цены, любят пробовать новое без крайностей.</p></div></div>
          <div className="relative ml-4 mb-4 before:absolute before:inset-0 before:translate-x-[-1rem] before:translate-y-4 before:rounded-lg before:border before:border-white/25"><Image src="/images/franchise-source/audience.png" alt="" width={1344} height={896} className="relative aspect-square w-full rounded-lg object-cover" /></div>
        </div>
      </section>
    </div>
    <button type="button" data-reveal onClick={onContact} className="mt-8 cursor-pointer self-start font-brand-mono text-sm underline decoration-brand-red underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Обсудить франшизу ↗</button>
  </>;
}
