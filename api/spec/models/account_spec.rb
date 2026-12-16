require "rails_helper"

RSpec.describe Account do
  subject(:account) { described_class.new(email: "ada@example.com", password: "correct-horse") }

  it { is_expected.to be_valid }

  it "defaults to the least privileged role" do
    expect(account).to be_viewer
  end

  it "rejects unknown roles" do
    account.role = "superuser"

    expect(account).not_to be_valid
  end

  it "normalises the email and keeps it unique" do
    account.save!
    duplicate = described_class.new(email: " ADA@Example.com ", password: "correct-horse")

    expect(duplicate).not_to be_valid
    expect(duplicate.errors).to be_of_kind(:email, :taken)
  end

  it "rejects malformed emails" do
    account.email = "ada"

    expect(account).not_to be_valid
  end

  it "requires a password of at least 12 characters" do
    account.password = "a" * 11
    expect(account).not_to be_valid

    account.password = "a" * 12
    expect(account).to be_valid
  end
end
