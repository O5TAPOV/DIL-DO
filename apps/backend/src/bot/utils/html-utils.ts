import { MessageEntity } from 'telegraf/types';

/**
 * Перетворює текст повідомлення з Telegram-сутностями (entities) у HTML рядок.
 * Вирішує проблему з UTF-16 сурогатними парами (емодзі), які зсувають офсети.
 */
export function messageToHtml(
  text: string,
  entities: MessageEntity[] = [],
): string {
  if (!entities.length) return escapeHtml(text).replace(/\n/g, '<br/>');

  let result = '';
  let offset = 0;

  // Telegram використовує UTF-16 code units для офсетів
  const utf16Text = text;

  // Сортуємо сутності за початковим офсетом
  const sortedEntities = [...entities].sort((a, b) => a.offset - b.offset);

  for (const entity of sortedEntities) {
    // Текст до сутності
    if (entity.offset > offset) {
      result += escapeHtml(utf16Text.substring(offset, entity.offset));
    }

    const entityText = utf16Text.substring(
      entity.offset,
      entity.offset + entity.length,
    );
    const escapedEntityText = escapeHtml(entityText);

    switch (entity.type) {
      case 'bold':
        result += `<b>${escapedEntityText}</b>`;
        break;
      case 'italic':
        result += `<i>${escapedEntityText}</i>`;
        break;
      case 'code':
        result += `<code>${escapedEntityText}</code>`;
        break;
      case 'pre':
        result += `<pre>${escapedEntityText}</pre>`;
        break;
      case 'underline':
        result += `<u>${escapedEntityText}</u>`;
        break;
      case 'strikethrough':
        result += `<s>${escapedEntityText}</s>`;
        break;
      case 'spoiler':
        result += `<tg-spoiler>${escapedEntityText}</tg-spoiler>`;
        break;
      case 'text_link':
        result += `<a href="${entity.url}">${escapedEntityText}</a>`;
        break;
      default:
        result += escapedEntityText;
        break;
    }

    offset = entity.offset + entity.length;
  }

  // Залишок тексту після останньої сутності
  if (offset < utf16Text.length) {
    result += escapeHtml(utf16Text.substring(offset));
  }

  // Telegram HTML parse mode підтримує звичайні переноси \n,
  // тому ми не замінюємо їх на <br/> якщо використовуємо HTML режим.
  return result;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
