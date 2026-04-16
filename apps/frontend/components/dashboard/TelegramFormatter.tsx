'use client';
import React from 'react';
import { motion } from 'framer-motion';

interface TelegramFormatterProps {
  text: string;
}

export const TelegramFormatter = ({ text }: TelegramFormatterProps) => {
  if (!text) return null;

  // Парсинг телеграм-стайл розмітки:
  // **bold** -> <strong>
  // --strike-- -> <del>
  // ||spoiler|| -> <span class="spoiler">
  
  const parseMarkup = (content: string) => {
    // 1. Спочатку замінимо спойлери на унікальні плейсхолдери, щоб не зламати інші регекси
    const spoilers: string[] = [];
    let textWithSpoilers = content.replace(/\|\|(.*?)\|\|/g, (_, p1) => {
      spoilers.push(p1);
      return `___SPOILER_${spoilers.length - 1}___`;
    });

    // 2. Жирний
    textWithSpoilers = textWithSpoilers.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // 2.5 Курсив (італік)
    // Порядок важливий: спочатку подвійні, потім одинарні
    textWithSpoilers = textWithSpoilers.replace(/__(.*?)__/g, '<em>$1</em>');
    textWithSpoilers = textWithSpoilers.replace(/(?<!_)_{1}(?!_)(.*?)(?<!_)_{1}(?!_)/g, '<em>$1</em>');
    textWithSpoilers = textWithSpoilers.replace(/(?<!\*)\*(?!\*)(.*?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');

    // 3. Закреслений
    textWithSpoilers = textWithSpoilers.replace(/--(.*?)--/g, '<del>$1</del>');



    // 4. Повертаємо спойлери як компоненти
    const parts = textWithSpoilers.split(/(___SPOILER_\d+___)/g);

    return parts.map((part, index) => {
      const spoilerMatch = part.match(/___SPOILER_(\d+)___/);
      if (spoilerMatch) {
        const id = parseInt(spoilerMatch[1]);
        return <Spoiler key={index}>{spoilers[id]}</Spoiler>;
      }

      // Для звичайного тексту (який може містити формований HTML в рядку)
      // В реальному проекті краще використовувати DOMParser або спеціальну бібліотеку, 
      // але для простоти зробимо невеликий небезпечний рендеринг (безпечно, бо новини пише лише адмін)
      return (
        <span 
          key={index} 
          dangerouslySetInnerHTML={{ __html: part }} 
        />
      );
    });
  };

  return <div className="leading-relaxed whitespace-pre-wrap">{parseMarkup(text)}</div>;
};

const Spoiler = ({ children }: { children: React.ReactNode }) => {
  const [isVisible, setIsVisible] = React.useState(false);

  return (
    <motion.span
      onClick={(e) => {
        e.stopPropagation();
        setIsVisible(!isVisible);
      }}
      animate={{ filter: isVisible ? 'blur(0px)' : 'blur(8px)' }}
      className={`cursor-help px-1 rounded bg-white/10 select-none transition-colors ${isVisible ? 'bg-transparent' : 'hover:bg-white/20'}`}
    >
      {children}
    </motion.span>
  );
};
