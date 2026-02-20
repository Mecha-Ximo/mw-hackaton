import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class TeamsService {
  private readonly logger = new Logger(TeamsService.name);
  private readonly webhookUrl =
    'https://mwea.webhook.office.com/webhookb2/d679312a-478a-42a5-ba1a-a9027711bfe6@b8d7ad48-53f4-4c29-a71c-0717f0d3a5d0/IncomingWebhook/8b7f5dab7fe648b2959a4b3fa07acfe4/88f23086-33da-4c2f-bda3-3ce4f78393ce/V2DSfxPeF9s8W9bzXdrjXYcC09qaWzvgYnYKTH1Nh6MmE1';

  async sendExpirationNotification(expiredRecords: any[]): Promise<void> {
    if (expiredRecords.length === 0) {
      this.logger.log('No expired records to notify');
      return;
    }

    try {
      // Group records by pseudonym
      const recordsByPseudonym = new Map<string, any[]>();
      expiredRecords.forEach((record) => {
        const pseudonym = record.Pseudonym;
        if (!recordsByPseudonym.has(pseudonym)) {
          recordsByPseudonym.set(pseudonym, []);
        }
        recordsByPseudonym.get(pseudonym).push(record);
      });

      // Create adaptive card message
      const card = this.createAdaptiveCard(expiredRecords, recordsByPseudonym);

      // Send to Teams webhook
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(card),
      });

      if (!response.ok) {
        throw new Error(`Teams webhook failed: ${response.statusText}`);
      }

      this.logger.log(
        `Successfully sent Teams notification for ${expiredRecords.length} expired records`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send Teams notification: ${error.message}`,
        error.stack,
      );
    }
  }

  private createAdaptiveCard(
    expiredRecords: any[],
    recordsByPseudonym: Map<string, any[]>,
  ) {
    // Create list of pseudonyms/emails with expired documents
    const pseudonymsList = Array.from(recordsByPseudonym.entries())
      .map(([pseudonym, records]) => {
        const documentTypes = records
          .map((r) => r.Documentacion || 'Unknown')
          .join(', ');

        // Check if email exists in any of the records for this pseudonym
        const email = records.find((r) => r.Email)?.Email;
        const identifier = email ? `${email} (${pseudonym})` : pseudonym;

        return `• **${identifier}**: ${documentTypes}`;
      })
      .join('\n\n');

    return {
      type: 'message',
      attachments: [
        {
          contentType: 'application/vnd.microsoft.card.adaptive',
          content: {
            type: 'AdaptiveCard',
            version: '1.4',
            body: [
              {
                type: 'Container',
                style: 'warning',
                items: [
                  {
                    type: 'TextBlock',
                    text: '⚠️ Health & Safety Documents Expiration Alert',
                    weight: 'Bolder',
                    size: 'Large',
                    color: 'Warning',
                  },
                ],
              },
              {
                type: 'TextBlock',
                text: `${expiredRecords.length} health and safety document(s) have expired or are about to expire.`,
                wrap: true,
                spacing: 'Medium',
              },
              {
                type: 'TextBlock',
                text: '**Action Required:** <at>Marta Pomer</at> - Please review and follow up with affected employees.',
                wrap: true,
                spacing: 'Medium',
                weight: 'Bolder',
              },
              {
                type: 'TextBlock',
                text: 'Affected Employees (Pseudonyms):',
                weight: 'Bolder',
                spacing: 'Medium',
              },
              {
                type: 'TextBlock',
                text: pseudonymsList,
                wrap: true,
                spacing: 'Small',
              },
              {
                type: 'FactSet',
                facts: [
                  {
                    title: 'Total Expired Documents:',
                    value: expiredRecords.length.toString(),
                  },
                  {
                    title: 'Affected Employees:',
                    value: recordsByPseudonym.size.toString(),
                  },
                  {
                    title: 'Notification Date:',
                    value: new Date().toLocaleString('en-US', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }),
                  },
                ],
                spacing: 'Medium',
              },
            ],
            actions: [
              {
                type: 'Action.OpenUrl',
                title: 'View Details',
                url: 'http://localhost:3000',
              },
            ],
            msteams: {
              entities: [
                {
                  type: 'mention',
                  text: '<at>Marta Pomer</at>',
                  mentioned: {
                    id: 'marta.pomerjimenez@maibornwolff.de',
                    name: 'Marta Pomer',
                  },
                },
              ],
            },
          },
        },
      ],
    };
  }
}
