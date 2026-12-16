require "rails_helper"

RSpec.describe "Database seeds" do
  def seed(demo_data: nil)
    original = ENV["SEED_DEMO_DATA"]
    ENV["SEED_DEMO_DATA"] = demo_data
    load Rails.root.join("db/seeds.rb")
  ensure
    ENV["SEED_DEMO_DATA"] = original
  end

  it "creates nothing unless demo data is requested" do
    seed

    expect(Account.count).to eq(0)
    expect(User.count).to eq(0)
  end

  it "creates one demo account for each role" do
    seed(demo_data: "true")

    expect(Account.pluck(:email, :role)).to contain_exactly(
      [ "admin@example.com", "admin" ], [ "viewer@example.com", "viewer" ]
    )
  end

  it "does not recreate demo users that were edited" do
    seed(demo_data: "true")
    User.first.update!(last_name: "King")

    expect { seed(demo_data: "true") }.not_to change { [ User.count, Account.count ] }
  end
end
