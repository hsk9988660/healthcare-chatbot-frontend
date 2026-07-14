export function DisclaimerBanner() {
  return (
    <div className="disclaimer-banner" role="note">
      <span className="disclaimer-icon" aria-hidden="true">
        ⚕
      </span>
      <p>
        This assistant answers general facility questions only — hours, departments,
        appointments, billing. It cannot diagnose symptoms or give medical advice.
        For emergencies, call your local emergency number immediately.
      </p>
    </div>
  );
}
