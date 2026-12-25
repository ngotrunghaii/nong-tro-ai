import mongoose from 'mongoose';

export const CROP_TYPES = [
  'durian',
  'rice',
  'cassava',
  'corn',
  'vegetable',
  'fruit',
  'coffee',
  'pepper',
  'other',
];
export const AREA_UNITS = ['ha', 'm2'];
export const STAGES = [
  'planning',
  'seedling',
  'growing',
  'flowering',
  'harvesting',
  'completed',
];
export const WATER_SOURCES = ['rain', 'well', 'canal', 'river', 'tap', 'other'];
export const FARMING_METHODS = [
  'traditional',
  'organic',
  'vietgap',
  'hydroponic',
  'greenhouse',
  'other',
];
export const STATUSES = ['active', 'paused', 'archived'];

const cultivationAreaSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      immutable: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    cropType: {
      type: String,
      required: true,
      enum: CROP_TYPES,
    },
    areaSize: {
      type: Number,
      required: true,
      min: 0.0001,
    },
    areaUnit: {
      type: String,
      enum: AREA_UNITS,
      default: 'ha',
      required: true,
    },
    areaSizeM2: {
      type: Number,
      required: true,
      min: 0.01,
    },
    plantCount: {
      type: Number,
      default: null,
      min: 0,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    coordinates: {
      lat: {
        type: Number,
        default: null,
        min: -90,
        max: 90,
      },
      lng: {
        type: Number,
        default: null,
        min: -180,
        max: 180,
      },
    },
    latitude: {
      type: Number,
      default: null,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      default: null,
      min: -180,
      max: 180,
    },
    currentStage: {
      type: String,
      required: true,
      enum: STAGES,
    },
    stageHistory: [
      {
        stage: {
          type: String,
          required: true,
          enum: STAGES,
        },
        note: {
          type: String,
          maxlength: 255,
          default: '',
        },
        updatedAt: {
          type: Date,
          default: Date.now,
        },
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      }
    ],
    startDate: {
      type: Date,
      default: null,
    },
    expectedHarvestDate: {
      type: Date,
      default: null,
    },
    waterSource: {
      type: String,
      enum: WATER_SOURCES,
      default: null,
    },
    farmingMethod: {
      type: String,
      enum: FARMING_METHODS,
      default: null,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    image: {
      assetId: { type: String, default: null },
      publicId: { type: String, default: null },
      secureUrl: { type: String, default: null },
      resourceType: { type: String, enum: ['image'], default: 'image' },
      format: { type: String, lowercase: true, default: null },
      bytes: { type: Number, min: 1, default: null },
      width: { type: Number, min: 1, default: null },
      height: { type: Number, min: 1, default: null },
      version: { type: Number, min: 1, default: null },
      originalFilename: { type: String, default: null },
      uploadedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'active',
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'cultivationareas',
    timestamps: true,
    versionKey: '__v',
    optimisticConcurrency: true,
    strict: 'throw',
    strictQuery: true,
  }
);

// Pre-validate middleware
cultivationAreaSchema.pre('validate', function () {
  // 1. Calculate areaSizeM2
  if (this.areaSize != null && this.areaUnit != null) {
    if (this.areaUnit === 'ha') {
      this.areaSizeM2 = this.areaSize * 10000;
    } else if (this.areaUnit === 'm2') {
      this.areaSizeM2 = this.areaSize;
    }
  }

  // 2. Check coordinates
  if (this.coordinates) {
    const { lat, lng } = this.coordinates;
    if ((lat != null && lng == null) || (lat == null && lng != null)) {
      throw new Error('Tọa độ lat và lng phải đi cùng nhau');
    }
  }

  // 3. Validate date ranges & expectedHarvestDate >= startDate
  if (this.startDate) {
    const startYear = this.startDate.getFullYear();
    if (isNaN(startYear) || startYear < 1970 || startYear > 2100) {
      throw new Error('Năm bắt đầu không hợp lệ (phải từ 1970 đến 2100)');
    }
  }

  if (this.expectedHarvestDate) {
    const harvestYear = this.expectedHarvestDate.getFullYear();
    if (isNaN(harvestYear) || harvestYear < 1970 || harvestYear > 2100) {
      throw new Error('Năm dự kiến thu hoạch không hợp lệ (phải từ 1970 đến 2100)');
    }
  }

  if (this.startDate && this.expectedHarvestDate) {
    if (this.expectedHarvestDate < this.startDate) {
      throw new Error('Ngày dự kiến thu hoạch phải lớn hơn hoặc bằng ngày bắt đầu');
    }
  }

  // 4. Sync archivedAt with status
  if (this.status === 'archived') {
    if (!this.archivedAt) {
      this.archivedAt = new Date();
    }
  } else {
    this.archivedAt = null;
  }
});

// JSON Transform
cultivationAreaSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    ret.version = ret.__v ?? 0;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

// Indexes
cultivationAreaSchema.index(
  { user: 1, status: 1, updatedAt: -1 },
  { name: 'idx_owner_status_updated' }
);
cultivationAreaSchema.index(
  { user: 1, cropType: 1, status: 1, updatedAt: -1 },
  { name: 'idx_owner_crop_status_updated' }
);
cultivationAreaSchema.index(
  { user: 1, currentStage: 1, status: 1, updatedAt: -1 },
  { name: 'idx_owner_stage_status_updated' }
);
cultivationAreaSchema.index(
  { user: 1, status: 1, areaSizeM2: -1 },
  { name: 'idx_owner_status_area_desc' }
);
cultivationAreaSchema.index(
  { status: 1, archivedAt: 1 },
  { name: 'idx_status_archivedAt' }
);

const CultivationArea = mongoose.model(
  'CultivationArea',
  cultivationAreaSchema
);

export default CultivationArea;
