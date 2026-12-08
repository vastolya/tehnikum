// Общие параметры мозаики: используются и шейдерами, и симуляцией.
export const HOLD = 0.1; // сколько секунд собранный фрагмент держится после ухода курсора (плюс до 0,1 с случайно)
export const FOCAL = 2.5; // фокусное расстояние перспективы, в долях высоты

// Иллюстрация для мозаики. Контуры фрагментов собирает scripts/mosaic-mask.cjs (пресет с тем же именем).
export type MosaicArtwork = {
  image: string;
  pieces: string; // сглаженные контуры фрагментов в пикселях исходника, от крупных к мелким
  aspect: number; // пропорции иллюстрации
  radius: number; // базовый радиус пятен сборки и света, в долях высоты полотна
  transparent: boolean; // прозрачный фон: картинка лежит поверх фона родителя (в окне формы и футере — чёрного)
  fade: number; // насколько гаснет несобранная часть вне пятна света: при непрозрачном фоне темнеет, при прозрачном тает
  frame: string; // размер полотна в пропорциях иллюстрации внутри области
  media: string; // с какой ширины экрана мозаика работает
  hideBelow: string; // класс, скрывающий слой ниже этой ширины
  fallback: boolean; // растровая копия под холстом, пока WebGL не готов (только для непрозрачного фона)
};

// Hero: иллюстрация на весь экран, полотно накрывает экран.
export const HERO_MOSAIC: MosaicArtwork = {
  image: "/images/mosaic/illustration.png",
  pieces: "/images/mosaic/pieces.json",
  aspect: 8 / 3,
  radius: 0.75,
  transparent: false,
  fade: 0.15,
  frame: "aspect-[8/3] w-[max(100%,266.667dvh)]",
  media: "(min-width: 640px)", // на телефонах в hero анимация кухни
  hideBelow: "max-sm:hidden",
  fallback: true,
};

// Окно с формой: телефон из цветных контуров (папка PERM, «пермь телефон техникум 28.08.26»).
// Область — блок в пропорциях 3:2 за заголовком (см. ContactDialog), полотно заполняет её.
// От 768 px, где заголовок и форма стоят в две колонки; уже — окно просто чёрное.
export const PHONE_MOSAIC: MosaicArtwork = {
  image: "/images/mosaic/phone.png",
  pieces: "/images/mosaic/phone-pieces.json",
  aspect: 3 / 2,
  radius: 0.5,
  transparent: true,
  fade: 0.55,
  frame: "aspect-[3/2] w-full",
  media: "(min-width: 768px)",
  hideBelow: "max-md:hidden",
  fallback: false,
};

// Футер: повара из цветных контуров (папка 132, «graphik_without_color.svg» — контурная версия иллюстрации hero).
// Рисунок обрезан снизу и стоит на нижнем крае слайда; область — блок в пропорциях кадра (см. ClosingSlide).
export const KITCHEN_MOSAIC: MosaicArtwork = {
  image: "/images/mosaic/kitchen.png",
  pieces: "/images/mosaic/kitchen-pieces.json",
  aspect: 697.2 / 480.8,
  radius: 0.5,
  transparent: true,
  fade: 0.55,
  frame: "aspect-[697.2/480.8] w-full",
  fallback: false,
  media: "(min-width: 768px)",
  hideBelow: "max-md:hidden",
};
