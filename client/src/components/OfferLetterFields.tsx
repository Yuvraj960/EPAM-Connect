import { OFFER_ROLES } from '@epam-connect/shared';

interface OfferLetterFieldsProps {
  hasReceivedOfferLetter: boolean | null;
  offerRole: string;
  onChange: (next: { hasReceivedOfferLetter: boolean; offerRole: string }) => void;
  namePrefix?: string;
}

export function OfferLetterFields({
  hasReceivedOfferLetter,
  offerRole,
  onChange,
  namePrefix = 'offer',
}: OfferLetterFieldsProps) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div>
        <p className="text-sm font-medium text-slate-800">
          Have you received the Offer Letter? <span className="text-red-500">*</span>
        </p>
        <div className="mt-2 flex flex-wrap gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="radio"
              name={`${namePrefix}-received`}
              checked={hasReceivedOfferLetter === true}
              onChange={() =>
                onChange({
                  hasReceivedOfferLetter: true,
                  offerRole,
                })
              }
              className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Yes</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="radio"
              name={`${namePrefix}-received`}
              checked={hasReceivedOfferLetter === false}
              onChange={() =>
                onChange({
                  hasReceivedOfferLetter: false,
                  offerRole: '',
                })
              }
              className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>No</span>
          </label>
        </div>
      </div>

      {hasReceivedOfferLetter === true && (
        <div className="border-t border-slate-200 pt-3">
          <p className="text-sm font-medium text-slate-800">
            Select your role <span className="text-red-500">*</span>
          </p>
          <div className="mt-2 space-y-2">
            {OFFER_ROLES.map((roleOption) => (
              <label
                key={roleOption}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:border-blue-300"
              >
                <input
                  type="radio"
                  name={`${namePrefix}-role`}
                  value={roleOption}
                  checked={offerRole === roleOption}
                  onChange={() =>
                    onChange({
                      hasReceivedOfferLetter: true,
                      offerRole: roleOption,
                    })
                  }
                  className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>{roleOption}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
