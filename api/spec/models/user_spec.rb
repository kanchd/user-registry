require "rails_helper"

RSpec.describe User do
  subject(:user) { described_class.new(attributes) }

  let(:attributes) { { first_name: "Ada", last_name: "Lovelace", date_of_birth: "1990-12-10" } }

  it { is_expected.to be_valid }

  %i[first_name last_name].each do |name|
    describe name.to_s do
      it "is required" do
        user[name] = "   "

        expect(user).not_to be_valid
        expect(user.errors).to be_of_kind(name, :blank)
      end

      it "allows up to 100 characters" do
        user[name] = "a" * 100
        expect(user).to be_valid

        user[name] = "a" * 101
        expect(user).not_to be_valid
      end

      it "strips surrounding and repeated whitespace" do
        user[name] = "  Mary   Jane "

        expect(user[name]).to eq("Mary Jane")
      end
    end
  end

  describe "date_of_birth" do
    it "is required" do
      user.date_of_birth = nil

      expect(user).not_to be_valid
      expect(user.errors).to be_of_kind(:date_of_birth, :blank)
    end

    [ "1990-02-30", "01/02/1990", "1990-1-2", "1990-01-02T00:00:00Z", "yesterday", 19900102 ].each do |value|
      it "rejects #{value.inspect} as an invalid date" do
        user.date_of_birth = value

        expect(user).not_to be_valid
        expect(user.errors.details[:date_of_birth]).to eq([ { error: :invalid_date } ])
      end
    end

    it "accepts a leap day" do
      user.date_of_birth = "2000-02-29"

      expect(user).to be_valid
    end

    it "accepts today but not tomorrow" do
      user.date_of_birth = Date.current
      expect(user).to be_valid

      user.date_of_birth = Date.tomorrow
      expect(user).not_to be_valid
      expect(user.errors).to be_of_kind(:date_of_birth, :in_future)
    end

    it "stays valid after being loaded from the database" do
      user.save!

      expect(described_class.find(user.id)).to be_valid
    end
  end
end
