class Account < ApplicationRecord
  has_secure_password

  enum :role, { viewer: "viewer", admin: "admin" }, default: :viewer, validate: true

  normalizes :email, with: ->(email) { email.strip.downcase }

  validates :email, presence: true, uniqueness: true, format: { with: URI::MailTo::EMAIL_REGEXP, allow_blank: true }
  validates :password, length: { minimum: 12 }, allow_nil: true
end
