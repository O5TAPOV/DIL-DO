import { Injectable } from '@nestjs/common';
import { prisma } from '../../prisma/prisma.client';

@Injectable()
export class BroadcastsService {
  private prisma = prisma;

  async getSentBroadcasts() {
    const broadcasts = await this.prisma.broadcast.findMany({
      where: { status: 'SENT' },
      include: {
        pollAnswers: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return broadcasts.map((b) => {
      const results =
        b.pollAnswers.length > 0
          ? {
              total: b.pollAnswers.length,
              yes: b.pollAnswers.filter((a) => a.answer === 'yes').length,
              no: b.pollAnswers.filter((a) => a.answer === 'no').length,
              custom: b.pollAnswers.filter((a) =>
                a.answer.startsWith('[СВІЙ ВАРІАНТ]'),
              ).length,
            }
          : null;

      return {
        id: b.id,
        title: b.title,
        version: b.version,
        content: b.content,
        createdAt: b.createdAt,
        type: b.pollAnswers.length > 0 ? 'POLL' : 'UPDATE',
        results,
      };
    });
  }
}
