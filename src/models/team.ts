import {
  type Model,
  model,
  models,
  Schema,
  Types,
} from 'mongoose';

import type { Team } from '../interfaces/team.interface';

const teamSchema = new Schema<Team>(
  {
    externalId: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    shortName: {
      type: String,
      trim: true,
    },
    logoUrl: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: null,
    },
    mobileImageUrl: {
      type: String,
      trim: true,
      default: null,
    },
    country: {
      type: Types.ObjectId,
      ref: 'Country',
    },
    leagues: [
      {
        type: Types.ObjectId,
        ref: 'League',
      },
    ],
    sourceUrl: {
      type: String,
      trim: true,
    },
    scrapedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

teamSchema.index({ externalId: 1 }, { unique: true });
teamSchema.index({ name: 1 });
teamSchema.index({ leagues: 1 });

export const TeamModel =
  (models.Team as Model<Team> | undefined) ?? model<Team>('Team', teamSchema);
