import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, Profile } from "passport-google-oauth20";

export interface GoogleUserPayload {
  googleId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.getOrThrow<string>("GOOGLE_CLIENT_ID"),
      clientSecret: configService.getOrThrow<string>("GOOGLE_CLIENT_SECRET"),
      callbackURL: configService.getOrThrow<string>("GOOGLE_CALLBACK_URL"),
      scope: ["email", "profile"],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<GoogleUserPayload> {
    const email = profile.emails?.[0]?.value;
    const isVerified = profile.emails?.[0]?.verified;
    if (!email || !isVerified) {
      throw new UnauthorizedException("Email not verified or not provided by Google");
    }
    const firstName = profile.name?.givenName;
    const lastName = profile.name?.familyName;
    if (!firstName || !lastName) {
      throw new UnauthorizedException("First name or last name not provided by Google");
    }
    const user: GoogleUserPayload = {
      googleId: profile.id,
      email,
      firstName,
      lastName,
      avatarUrl: profile.photos?.[0]?.value,
    };
    return user;
  }
}
