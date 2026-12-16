class User < ApplicationRecord
  ISO_8601_DATE = /\A\d{4}-\d{2}-\d{2}\z/

  normalizes :first_name, :last_name, with: ->(name) { name.squish }

  validates :first_name, :last_name, presence: true, length: { maximum: 100 }
  validate :date_of_birth_is_a_past_date

  private

  # Active Record casts unparseable dates to nil and guesses at ambiguous ones
  # such as 01/02/1990, so check the value as it was submitted.
  def date_of_birth_is_a_past_date
    submitted = date_of_birth_before_type_cast

    if submitted.blank?
      errors.add(:date_of_birth, :blank)
    elsif date_of_birth.nil? || !submitted.to_s.match?(ISO_8601_DATE)
      errors.add(:date_of_birth, :invalid_date, message: "must be a valid date in YYYY-MM-DD format")
    elsif date_of_birth.future?
      errors.add(:date_of_birth, :in_future, message: "can't be in the future")
    end
  end
end
