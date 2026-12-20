// DataDetection DDMatch classes registered natively in NacreDdMatchBridge.mm.

declare class DDMatch extends NSObject {
  protected constructor();
  readonly matchedString: string;
}

declare class DDMatchLink extends DDMatch {
  private constructor();
  readonly URL: string;
}

declare class DDMatchPhoneNumber extends DDMatch {
  private constructor();
  readonly phoneNumber: string;
  readonly label: string | null;
}

declare class DDMatchEmailAddress extends DDMatch {
  private constructor();
  readonly emailAddress: string;
  readonly label: string | null;
}

declare class DDMatchPostalAddress extends DDMatch {
  private constructor();
  readonly street: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly postalCode: string | null;
  readonly country: string | null;
}

declare class DDMatchCalendarEvent extends DDMatch {
  private constructor();
  readonly isAllDay: boolean;
  readonly startDate: Date | null;
  readonly startTimeZone: string | null;
  readonly endDate: Date | null;
  readonly endTimeZone: string | null;
}

declare class DDMatchShipmentTrackingNumber extends DDMatch {
  private constructor();
  readonly carrier: string;
  readonly trackingNumber: string;
}

declare class DDMatchFlightNumber extends DDMatch {
  private constructor();
  readonly airline: string;
  readonly flightNumber: string;
}

declare class DDMatchMoneyAmount extends DDMatch {
  private constructor();
  readonly currency: string;
  readonly amount: number;
}
