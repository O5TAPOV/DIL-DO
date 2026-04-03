import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor() {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    super({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: 'http://localhost:3001/auth/google/callback',
      scope: [
        'email',
        'profile',
        'https://www.googleapis.com/auth/classroom.courses.readonly', // Доступ до списку курсів
        'https://www.googleapis.com/auth/classroom.coursework.me.readonly', // Доступ до завдань
        'https://www.googleapis.com/auth/classroom.rosters.readonly',
      ],
      accessType: 'offline',
      prompt: 'consent',
      include_granted_scopes: true,
    } as any);
  }

  authorizationParams(): { [key: string]: string } {
    return {
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    };
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<any> {
    /* eslint-disable @typescript-eslint/no-unsafe-assignment */
    /* eslint-disable @typescript-eslint/no-unsafe-member-access */
    console.log('--- GOOGLE TOKENS ---');
    console.log('Access:', accessToken ? 'YES' : 'NO');
    console.log('Refresh:', refreshToken ? 'YES' : 'NO');
    const { name, emails, photos } = profile;
    const user = {
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      picture: photos[0].value,
      accessToken,
      refreshToken,
    };
    done(null, user);
  }
}
