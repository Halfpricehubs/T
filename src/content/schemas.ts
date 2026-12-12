import { z } from 'zod';
export const schemas = {
  pages: {
    home: z.object({
      "hero": z.object({
        "headline": z.string(),
        "subtext": z.string(),
        "inputLabel": z.string(),
        "inputPlaceholder": z.string(),
        "ctaLabel": z.string(),
        "hint": z.string()
      }),
      "ticker": z.object({
        "label": z.string(),
        "items": z.array(z.string())
      }),
      "carriers": z.object({
        "title": z.string(),
        "disclaimer": z.string(),
        "items": z.array(z.object({
          "id": z.string(),
          "name": z.string()
        }))
      }),
      "services": z.object({
        "title": z.string(),
        "subtitle": z.string(),
        "items": z.array(z.object({
          "id": z.string(),
          "name": z.string(),
          "description": z.string()
        }))
      }),
      "howItWorks": z.object({
        "title": z.string(),
        "subtitle": z.string(),
        "steps": z.array(z.object({
          "id": z.string(),
          "number": z.string(),
          "title": z.string(),
          "description": z.string()
        }))
      }),
      "stats": z.object({
        "items": z.array(z.object({
          "id": z.string(),
          "value": z.string(),
          "label": z.string()
        }))
      })
    }),
    track: z.object({
      "heading": z.string(),
      "subtext": z.string(),
      "inputLabel": z.string(),
      "inputPlaceholder": z.string(),
      "ctaLabel": z.string(),
      "hint": z.string(),
      "demoLabel": z.string(),
      "transparencyNotice": z.string()
    }),
    track_result: z.object({
      "transparencyNotice": z.string(),
      "notFoundHeading": z.string(),
      "notFoundText": z.string(),
      "trackAnotherLabel": z.string(),
      "shareLabel": z.string(),
      "copiedLabel": z.string(),
      "statusLabels": z.object({
        "registered": z.string(),
        "picked_up": z.string(),
        "in_transit": z.string(),
        "out_for_delivery": z.string(),
        "delivered": z.string(),
        "delayed": z.string(),
        "exception": z.string(),
        "returned": z.string()
      })
    }),
    how_it_works: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "heading": z.string(),
        "subtext": z.string()
      }),
      "steps": z.array(z.object({
        "id": z.string(),
        "number": z.string(),
        "title": z.string(),
        "description": z.string()
      })),
      "transparency": z.object({
        "heading": z.string(),
        "body": z.array(z.object({
          "id": z.string(),
          "text": z.string()
        }))
      }),
      "faqTeaser": z.object({
        "heading": z.string(),
        "subtext": z.string(),
        "label": z.string()
      })
    }),
    services: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "heading": z.string(),
        "subtext": z.string()
      }),
      "services": z.array(z.object({
        "id": z.string(),
        "title": z.string(),
        "description": z.string(),
        "icon": z.string()
      })),
      "carriers": z.object({
        "heading": z.string(),
        "subtext": z.string(),
        "names": z.array(z.string())
      }),
      "cta": z.object({
        "heading": z.string(),
        "subtext": z.string(),
        "primaryLabel": z.string(),
        "secondaryLabel": z.string()
      })
    }),
    about: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "heading": z.string(),
        "subtext": z.string()
      }),
      "mission": z.object({
        "heading": z.string(),
        "body": z.array(z.object({
          "id": z.string(),
          "text": z.string()
        }))
      }),
      "values": z.array(z.object({
        "id": z.string(),
        "title": z.string(),
        "description": z.string()
      })),
      "platform": z.object({
        "heading": z.string(),
        "body": z.array(z.object({
          "id": z.string(),
          "text": z.string()
        }))
      }),
      "cta": z.object({
        "heading": z.string(),
        "subtext": z.string(),
        "label": z.string()
      })
    }),
    contact: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "heading": z.string(),
        "subtext": z.string()
      }),
      "form": z.object({
        "nameLabel": z.string(),
        "emailLabel": z.string(),
        "subjectLabel": z.string(),
        "messageLabel": z.string(),
        "submitLabel": z.string(),
        "successHeading": z.string(),
        "successText": z.string(),
        "subjectOptions": z.array(z.string())
      }),
      "info": z.object({
        "heading": z.string(),
        "trackingNote": z.string(),
        "trackingLabel": z.string(),
        "responseTime": z.string()
      }),
      "faqNote": z.object({
        "text": z.string(),
        "label": z.string()
      })
    }),
    faq: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "heading": z.string(),
        "subtext": z.string()
      }),
      "categories": z.array(z.object({
        "id": z.string(),
        "title": z.string(),
        "questions": z.array(z.object({
          "id": z.string(),
          "question": z.string(),
          "answer": z.string()
        }))
      })),
      "cta": z.object({
        "heading": z.string(),
        "subtext": z.string(),
        "label": z.string()
      })
    }),
    privacy: z.object({
      "title": z.string(),
      "lastUpdated": z.string(),
      "intro": z.string(),
      "sections": z.array(z.object({
        "id": z.string(),
        "heading": z.string(),
        "body": z.array(z.object({
          "id": z.string(),
          "text": z.string()
        }))
      }))
    }),
    terms: z.object({
      "title": z.string(),
      "lastUpdated": z.string(),
      "intro": z.string(),
      "sections": z.array(z.object({
        "id": z.string(),
        "heading": z.string(),
        "body": z.array(z.object({
          "id": z.string(),
          "text": z.string()
        }))
      }))
    }),
    admin_notifications: z.object({
      "pageTitle": z.string(),
      "pageDescription": z.string(),
      "templatePreview": z.object({
        "heading": z.string(),
        "statusLabel": z.string(),
        "tabs": z.object({
          "html": z.string(),
          "text": z.string(),
          "fallback": z.string()
        }),
        "subjectPrefix": z.string(),
        "copyButton": z.string(),
        "copiedButton": z.string()
      }),
      "sendForm": z.object({
        "heading": z.string(),
        "description": z.string(),
        "fields": z.object({
          "shipmentRef": z.string(),
          "status": z.string(),
          "recipientName": z.string(),
          "recipientEmail": z.string()
        }),
        "placeholders": z.object({
          "shipmentRef": z.string(),
          "recipientName": z.string(),
          "recipientEmail": z.string()
        }),
        "submitButton": z.string(),
        "successMessage": z.string(),
        "failureMessage": z.string(),
        "fallbackToggle": z.string()
      }),
      "history": z.object({
        "heading": z.string(),
        "emptyState": z.string(),
        "columns": z.object({
          "shipment": z.string(),
          "status": z.string(),
          "recipient": z.string(),
          "result": z.string(),
          "sent": z.string()
        }),
        "resultLabels": z.object({
          "sent": z.string(),
          "failed": z.string(),
          "skipped": z.string()
        }),
        "pagination": z.object({
          "previous": z.string(),
          "next": z.string()
        })
      })
    }),
    admin_reports: z.object({
      "pageTitle": z.string(),
      "pageDescription": z.string(),
      "filters": z.object({
        "dateFromLabel": z.string(),
        "dateToLabel": z.string(),
        "applyButton": z.string(),
        "exportButton": z.string()
      }),
      "summary": z.object({
        "totalShipments": z.string(),
        "deliveryRate": z.string(),
        "inTransit": z.string(),
        "exceptions": z.string()
      }),
      "sections": z.object({
        "byStatus": z.string(),
        "byCourier": z.string(),
        "byOrigin": z.string(),
        "byDestination": z.string(),
        "byService": z.string(),
        "trend": z.string()
      }),
      "emptyState": z.string(),
      "loadingText": z.string(),
      "noData": z.string()
    }),
    admin_audit_logs: z.object({
      "pageTitle": z.string(),
      "pageDescription": z.string(),
      "readOnlyBadge": z.string(),
      "filters": z.object({
        "dateFromLabel": z.string(),
        "dateToLabel": z.string(),
        "actionLabel": z.string(),
        "actionPlaceholder": z.string(),
        "entityLabel": z.string(),
        "entityPlaceholder": z.string(),
        "adminLabel": z.string(),
        "adminPlaceholder": z.string(),
        "applyButton": z.string(),
        "clearButton": z.string()
      }),
      "table": z.object({
        "colTimestamp": z.string(),
        "colAdmin": z.string(),
        "colAction": z.string(),
        "colEntity": z.string(),
        "colDetail": z.string(),
        "colIP": z.string(),
        "noEntity": z.string(),
        "noDetail": z.string(),
        "noIP": z.string()
      }),
      "emptyState": z.string(),
      "pagination": z.object({
        "previous": z.string(),
        "next": z.string(),
        "pageOf": z.string()
      })
    }),
    admin_settings: z.object({
      "pageTitle": z.string(),
      "tabs": z.object({
        "website": z.string(),
        "account": z.string()
      }),
      "website": z.object({
        "sectionCompany": z.string(),
        "sectionBranding": z.string(),
        "sectionDateTime": z.string(),
        "fields": z.object({
          "companyName": z.string(),
          "companyTagline": z.string(),
          "supportEmail": z.string(),
          "supportPhone": z.string(),
          "websiteUrl": z.string(),
          "trackingPrefix": z.string(),
          "trackingPrefixHint": z.string(),
          "timezone": z.string(),
          "dateFormat": z.string(),
          "timeFormat": z.string(),
          "currency": z.string(),
          "footerText": z.string()
        }),
        "saveButton": z.string(),
        "savedMessage": z.string(),
        "errorMessage": z.string()
      }),
      "account": z.object({
        "sectionProfile": z.string(),
        "sectionPassword": z.string(),
        "sectionDanger": z.string(),
        "fields": z.object({
          "name": z.string(),
          "email": z.string(),
          "currentPassword": z.string(),
          "newPassword": z.string(),
          "confirmPassword": z.string()
        }),
        "updateProfileButton": z.string(),
        "changePasswordButton": z.string(),
        "profileSaved": z.string(),
        "passwordSaved": z.string(),
        "passwordMismatch": z.string(),
        "passwordTooShort": z.string(),
        "signOutAllButton": z.string(),
        "signOutAllConfirm": z.string(),
        "signOutAllDone": z.string()
      })
    }),
    admin_shipment_detail: z.object({
      "copyTrackingUrl": z.string(),
      "copied": z.string(),
      "publicView": z.string(),
      "edit": z.string(),
      "sectionRoute": z.string(),
      "sectionSender": z.string(),
      "sectionRecipient": z.string(),
      "sectionShipmentDetails": z.string(),
      "sectionInternalNotes": z.string(),
      "sectionRecordInfo": z.string(),
      "sectionTrackingEvents": z.string(),
      "addEvent": z.string(),
      "editEventTitle": z.string(),
      "newEventTitle": z.string(),
      "labelStatus": z.string(),
      "labelLocation": z.string(),
      "labelDescription": z.string(),
      "labelEventTime": z.string(),
      "labelVisibleToCustomers": z.string(),
      "cancel": z.string(),
      "saveChanges": z.string(),
      "addEventBtn": z.string(),
      "noEventsYet": z.string(),
      "tagInternal": z.string(),
      "tagPublic": z.string()
    })
  }
};
export type Schemas = typeof schemas;